package com.diegomb.repo;

import com.diegomb.model.Categoria;

public interface ICategoriaRepo {

    Categoria findById(Integer idCategoria);
}
