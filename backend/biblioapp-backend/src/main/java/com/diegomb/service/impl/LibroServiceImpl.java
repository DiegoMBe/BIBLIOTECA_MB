package com.diegomb.service.impl;

import com.diegomb.exception.ModelConflictException;
import com.diegomb.exception.ModelValidationException;
import com.diegomb.model.Libro;
import com.diegomb.repo.ICategoriaRepo;
import com.diegomb.repo.IGenericRepo;
import com.diegomb.repo.ILibroRepo;
import com.diegomb.service.ILibroService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.unit.DataSize;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class LibroServiceImpl extends CRUDImpl<Libro, Integer> implements ILibroService {

    private final ILibroRepo repo;
    private final ICategoriaRepo categoriaRepo;

    // Cliente HTTP para Supabase Storage: 5 s para conectar y 30 s para la respuesta
    private final RestClient restClient = crearRestClient();

    @Value("${supabase.url}")
    private String supabaseUrl;
    @Value("${supabase.key}")
    private String supabaseKey;
    @Value("${supabase.bucket}")
    private String supabaseBucket;
    @Value("${biblioapp.libro.foto.max-size}")
    private DataSize fotoMaxSize;

    @Override
    protected IGenericRepo<Libro, Integer> getRepo() {
        return repo;
    }

    // Ordenado por id: sin orden, el registro editado se iba al final del listado
    @Override
    public List<Libro> findAll() throws Exception {
        return repo.findAllByOrderByIdLibroAsc();
    }

    // Si no se indican ejemplares al crear, el libro empieza con 10
    @Override
    public Libro save(Libro libro) throws Exception {
        libro.setIdLibro(null); // Se ignora el id recibido: con un id existente, el POST sobrescribiría ese libro
        if (repo.existeIsbn(sinGuiones(libro.getIsbn()))) {
            throw isbnRepetido(libro);
        }
        if (libro.getDisponible() == null) {
            libro.setDisponible(10);
        }
        return super.save(libro);
    }

    // Si no se indican ejemplares al actualizar, se conserva el valor actual de la BD (no se reinicia a 10)
    @Override
    public Libro update(Integer id, Libro libro) throws Exception {
        Libro existente = this.findById(id);
        if (repo.existeIsbnEnOtroLibro(sinGuiones(libro.getIsbn()), id)) {
            throw isbnRepetido(libro);
        }
        // Al actualizar, Hibernate falla con 500 antes de llegar a la FK; al crear, la FK ya responde 409
        validarCategoria(libro);
        if (libro.getDisponible() == null) {
            libro.setDisponible(existente.getDisponible());
        }
        return super.update(id, libro);
    }

    // El libro se valida antes de subir: así un 404 o un 409 no deja archivos huérfanos en el bucket
    @Override
    public Libro saveWithPhoto(Libro libro, MultipartFile file) throws Exception {
        if (hayArchivo(file)) {
            Foto foto = leerFoto(file);
            if (repo.existeIsbn(sinGuiones(libro.getIsbn()))) {
                throw isbnRepetido(libro);
            }
            validarCategoria(libro); // Aquí no se puede esperar a la FK: el archivo ya estaría subido
            libro.setFotoUrl(subirFoto(foto));
        }
        return this.save(libro);
    }

    @Override
    public Libro updateWithPhoto(Integer id, Libro libro, MultipartFile file) throws Exception {
        if (hayArchivo(file)) {
            Foto foto = leerFoto(file);
            var _ = this.findById(id);
            if (repo.existeIsbnEnOtroLibro(sinGuiones(libro.getIsbn()), id)) {
                throw isbnRepetido(libro);
            }
            validarCategoria(libro);
            libro.setFotoUrl(subirFoto(foto));
        }
        return this.update(id, libro);
    }

    private void validarCategoria(Libro libro) {
        Integer idCategoria = libro.getCategoria().getIdCategoria();
        if (!categoriaRepo.existsById(idCategoria)) {
            throw new ModelConflictException("CATEGORIA ID NOT FOUND: " + idCategoria);
        }
    }

    // Solo para comparar: el ISBN se guarda tal como se escribió
    private String sinGuiones(String isbn) {
        return isbn.replace("-", "");
    }

    private ModelConflictException isbnRepetido(Libro libro) {
        return new ModelConflictException("ISBN YA REGISTRADO: " + libro.getIsbn());
    }

    private boolean hayArchivo(MultipartFile file) {
        return file != null && !file.isEmpty();
    }

    // El tipo sale del contenido (firma de los primeros bytes), no del nombre ni del Content-Type que declara el cliente
    private Foto leerFoto(MultipartFile file) throws IOException {
        if (file.getSize() > fotoMaxSize.toBytes()) {
            throw new ModelValidationException("LA FOTO SUPERA EL TAMAÑO MÁXIMO DE " + fotoMaxSize.toMegabytes() + " MB");
        }
        byte[] contenido = file.getBytes();
        if (tieneFirma(contenido, 0, 0xFF, 0xD8, 0xFF)) {
            return new Foto(contenido, MediaType.IMAGE_JPEG, "jpg");
        }
        if (tieneFirma(contenido, 0, 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A)) {
            return new Foto(contenido, MediaType.IMAGE_PNG, "png");
        }
        if (tieneFirma(contenido, 0, 'R', 'I', 'F', 'F') && tieneFirma(contenido, 8, 'W', 'E', 'B', 'P')) {
            return new Foto(contenido, MediaType.parseMediaType("image/webp"), "webp");
        }
        throw new ModelValidationException("FORMATO DE FOTO NO ADMITIDO (SOLO JPEG, PNG O WEBP)");
    }

    private boolean tieneFirma(byte[] contenido, int desde, int... firma) {
        if (contenido.length < desde + firma.length) {
            return false;
        }
        for (int i = 0; i < firma.length; i++) {
            if (contenido[desde + i] != (byte) firma[i]) {
                return false;
            }
        }
        return true;
    }

    // Sube la foto al bucket público y devuelve su URL pública
    private String subirFoto(Foto foto) {
        if (supabaseUrl.isBlank() || supabaseKey.isBlank()) {
            throw new IllegalStateException("FALTA CONFIGURAR SUPABASE_URL O SUPABASE_SERVICE_ROLE_KEY");
        }
        String base = supabaseUrl.replaceAll("/+$", "") + "/storage/v1/object/";
        // El nombre no depende del id del libro: se puede subir antes de guardarlo
        String objeto = supabaseBucket + "/libros/" + UUID.randomUUID() + "." + foto.extension();
        try {
            restClient.post()
                    .uri(base + objeto)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + supabaseKey)
                    .header("apikey", supabaseKey)
                    .header("x-upsert", "false")
                    .contentType(foto.tipo()) // Sin esto la imagen quedaría como application/octet-stream
                    .body(foto.contenido())
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ex) {
            log.error("No se pudo subir la foto a Supabase Storage", ex); // El detalle solo va al log, no al cliente
            throw new IllegalStateException("NO SE PUDO SUBIR LA FOTO", ex);
        }
        return base + "public/" + objeto;
    }

    private static RestClient crearRestClient() {
        HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(30));
        return RestClient.builder().requestFactory(factory).build();
    }

    // Foto ya validada: sus bytes, su tipo detectado y la extensión que le corresponde
    private record Foto(byte[] contenido, MediaType tipo, String extension) {
    }
}
