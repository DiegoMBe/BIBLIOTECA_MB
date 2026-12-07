package com.diegomb.service.impl;

import com.diegomb.exception.ModelConflictException;
import com.diegomb.model.Libro;
import com.diegomb.repo.ICategoriaRepo;
import com.diegomb.repo.IGenericRepo;
import com.diegomb.repo.ILibroRepo;
import com.diegomb.service.ILibroService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class LibroServiceImpl extends CRUDImpl<Libro, Integer> implements ILibroService {

    private final ILibroRepo repo;
    private final ICategoriaRepo categoriaRepo;

    @Override
    protected IGenericRepo<Libro, Integer> getRepo() {
        return repo;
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
        Integer idCategoria = libro.getCategoria().getIdCategoria();
        if (!categoriaRepo.existsById(idCategoria)) {
            throw new ModelConflictException("CATEGORIA ID NOT FOUND: " + idCategoria);
        }
        if (libro.getDisponible() == null) {
            libro.setDisponible(existente.getDisponible());
        }
        return super.update(id, libro);
    }

    // Solo para comparar: el ISBN se guarda tal como se escribió
    private String sinGuiones(String isbn) {
        return isbn.replace("-", "");
    }

    private ModelConflictException isbnRepetido(Libro libro) {
        return new ModelConflictException("ISBN YA REGISTRADO: " + libro.getIsbn());
    }
}
