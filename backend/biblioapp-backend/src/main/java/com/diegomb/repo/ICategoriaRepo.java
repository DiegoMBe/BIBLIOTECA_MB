package com.diegomb.repo;

import com.diegomb.model.Categoria;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ICategoriaRepo extends IGenericRepo<Categoria, Integer> { // Con JpaRepository tengo varios métodos para operar con la BD

    // Query derivada del nombre: Spring genera "order by idCategoria asc".
    // Sin ORDER BY, PostgreSQL devuelve las filas en orden físico y un UPDATE mueve la fila al final
    List<Categoria> findAllByOrderByIdCategoriaAsc();

    //Categoria findById(Integer idCategoria);
}
