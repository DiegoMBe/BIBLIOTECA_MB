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
}
