package com.diegomb.service.impl;

import com.diegomb.dto.DetalleReservaDTO;
import com.diegomb.dto.ReservaDTO;
import com.diegomb.exception.ModelConflictException;
import com.diegomb.exception.ModelNotFoundException;
import com.diegomb.exception.ModelValidationException;
import com.diegomb.model.Cliente;
import com.diegomb.model.DetalleReserva;
import com.diegomb.model.Libro;
import com.diegomb.model.Reserva;
import com.diegomb.model.Usuario;
import com.diegomb.repo.IClienteRepo;
import com.diegomb.repo.IGenericRepo;
import com.diegomb.repo.ILibroRepo;
import com.diegomb.repo.IReservaRepo;
import com.diegomb.repo.IUsuarioRepo;
import com.diegomb.service.IReservaService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ReservaServiceImpl extends CRUDImpl<Reserva, Integer> implements IReservaService {

    private final IReservaRepo repo;
    private final IClienteRepo clienteRepo;
    private final IUsuarioRepo usuarioRepo;
    private final ILibroRepo libroRepo;

    // Límites usados cuando falta una de las fechas de la búsqueda: así basta una sola consulta.
    // Ninguna reserva puede quedar fuera de ellos
    private static final LocalDateTime SIN_LIMITE_INFERIOR = LocalDateTime.of(1900, 1, 1, 0, 0);
    private static final LocalDateTime SIN_LIMITE_SUPERIOR = LocalDateTime.of(9999, 12, 31, 0, 0);

    // Usuario que registra la reserva hasta que exista el login con Supabase (JWT)
    @Value("${biblioapp.reserva.id-usuario-por-defecto}")
    private Integer idUsuarioPorDefecto;

    @Override
    protected IGenericRepo<Reserva, Integer> getRepo() {
        return repo;
    }

    // rollbackFor es obligatorio: sin él solo se revierte ante excepciones no comprobadas
    @Override
    @Transactional(rollbackFor = Exception.class)
    public Reserva saveTransactional(ReservaDTO dto) throws Exception {
        // Un mismo libro no puede repetirse dentro de la reserva
        Set<Integer> idsVistos = new HashSet<>();
        for (DetalleReservaDTO d : dto.getDetalle()) {
            if (!idsVistos.add(d.getIdLibro())) {
                throw new ModelValidationException("LIBRO REPETIDO EN LA RESERVA: " + d.getIdLibro());
            }
        }

        Cliente cliente = clienteRepo.findById(dto.getIdCliente())
                .orElseThrow(() -> new ModelNotFoundException("CLIENTE ID NOT FOUND: " + dto.getIdCliente()));
        Usuario usuario = usuarioRepo.findById(idUsuarioPorDefecto)
                .orElseThrow(() -> new IllegalStateException("USUARIO POR DEFECTO NOT FOUND: " + idUsuarioPorDefecto));

        List<Libro> libros = new ArrayList<>();
        List<String> noDisponibles = new ArrayList<>();
        for (DetalleReservaDTO d : dto.getDetalle()) {
            Libro libro = libroRepo.findById(d.getIdLibro())
                    .orElseThrow(() -> new ModelNotFoundException("LIBRO ID NOT FOUND: " + d.getIdLibro()));
            if (libro.getDisponible() == null || libro.getDisponible() <= 0) {
                noDisponibles.add("LIBRO NO DISPONIBLE: " + libro.getIdLibro() + " - " + libro.getTitulo());
            }
            libros.add(libro);
        }
        if (!noDisponibles.isEmpty()) {
            throw new ModelConflictException(String.join(", ", noDisponibles));
        }

        Reserva reserva = new Reserva();
        reserva.setFechaReserva(LocalDateTime.now());
        reserva.setCliente(cliente);
        reserva.setUsuario(usuario);

        List<DetalleReserva> detalles = new ArrayList<>();
        for (Libro libro : libros) {
            DetalleReserva detalle = new DetalleReserva();
            detalle.setLibro(libro);
            detalle.setReserva(reserva); // Sin este enlace id_reserva quedaría nulo
            detalles.add(detalle);
        }
        reserva.setDetalleReserva(detalles);

        // Descuento atómico de 1 ejemplar por libro; 0 filas = otro request se llevó el último ejemplar
        // (los Libro cargados quedan con el valor viejo en memoria, pero no se guardan ni se devuelven)
        for (Libro libro : libros) {
            if (libroRepo.descontarEjemplar(libro.getIdLibro()) == 0) {
                throw new ModelConflictException("LIBRO NO DISPONIBLE: " + libro.getIdLibro() + " - " + libro.getTitulo());
            }
        }

        // Solo se guarda la cabecera: los detalles se persisten por cascade = ALL
        return repo.save(reserva);
    }

    @Override
    public List<Reserva> findByCliente(Integer idCliente) throws Exception {
        if (!clienteRepo.existsById(idCliente)) {
            throw new ModelNotFoundException("CLIENTE ID NOT FOUND: " + idCliente);
        }
        return repo.findByCliente(idCliente);
    }

    @Override
    public List<Reserva> searchByDates(LocalDate date1, LocalDate date2) throws Exception {
        if (date1 == null && date2 == null) {
            throw new ModelValidationException("DEBE INDICAR AL MENOS UNA FECHA");
        }
        if (date1 != null && date2 != null && date1.isAfter(date2)) {
            throw new ModelValidationException("FECHA INICIAL POSTERIOR A LA FECHA FINAL");
        }
        // Días completos: [date1 00:00, date2 + 1 día 00:00). Solo date1 = desde ese día en adelante;
        // solo date2 = hasta ese día (incluido) hacia atrás
        LocalDateTime desde = date1 != null ? date1.atStartOfDay() : SIN_LIMITE_INFERIOR;
        LocalDateTime hasta = date2 != null ? date2.plusDays(1).atStartOfDay() : SIN_LIMITE_SUPERIOR;
        return repo.searchByDates(desde, hasta);
    }

    @Override
    public List<Reserva> searchByLibro(String isbn, String titulo, String autor) throws Exception {
        String isbnLimpio = blankToNull(isbn == null ? null : isbn.replace("-", "").replace(" ", ""));
        String tituloLimpio = blankToNull(titulo);
        String autorLimpio = blankToNull(autor);
        if (isbnLimpio == null && tituloLimpio == null && autorLimpio == null) {
            throw new ModelValidationException("DEBE INDICAR ISBN, TITULO O AUTOR");
        }
        return repo.searchByLibro(isbnLimpio, tituloLimpio, autorLimpio);
    }

    // Texto recortado, o null si viene vacío
    private String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
