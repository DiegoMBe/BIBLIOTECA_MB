package com.diegomb.repo;

import com.diegomb.model.Usuario;

import java.util.List;

public interface IUsuarioRepo extends IGenericRepo<Usuario, Integer> {

    // Query derivada del nombre: Spring genera "order by idUsuario asc".
    // Sin ORDER BY, PostgreSQL devuelve las filas en orden físico y un UPDATE mueve la fila al final
    List<Usuario> findAllByOrderByIdUsuarioAsc();
}
