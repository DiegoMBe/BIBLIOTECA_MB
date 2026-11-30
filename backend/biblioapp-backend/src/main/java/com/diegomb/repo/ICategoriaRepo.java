package com.diegomb.repo;

import com.diegomb.model.Categoria;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ICategoriaRepo extends JpaRepository<Categoria, Integer> { // Con JpaRepository tengo varios métodos para operar con la BD

    //Categoria findById(Integer idCategoria);
}
