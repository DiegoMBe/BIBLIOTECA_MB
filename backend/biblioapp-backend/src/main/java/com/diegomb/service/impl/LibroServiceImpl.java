package com.diegomb.service.impl;

import com.diegomb.model.Libro;
import com.diegomb.repo.IGenericRepo;
import com.diegomb.repo.ILibroRepo;
import com.diegomb.service.ILibroService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class LibroServiceImpl extends CRUDImpl<Libro, Integer> implements ILibroService {

    private final ILibroRepo repo;

    @Override
    protected IGenericRepo<Libro, Integer> getRepo() {
        return repo;
    }

    // Si no se indican ejemplares al crear, el libro empieza con 10
    @Override
    public Libro save(Libro libro) throws Exception {
        if (libro.getDisponible() == null) {
            libro.setDisponible(10);
        }
        return super.save(libro);
    }

    // Si no se indican ejemplares al actualizar, se conserva el valor actual de la BD (no se reinicia a 10)
    @Override
    public Libro update(Integer id, Libro libro) throws Exception {
        Libro existente = this.findById(id);
        if (libro.getDisponible() == null) {
            libro.setDisponible(existente.getDisponible());
        }
        return super.update(id, libro);
    }
}
