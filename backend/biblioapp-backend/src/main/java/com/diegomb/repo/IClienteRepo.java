package com.diegomb.repo;

import com.diegomb.model.Cliente;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IClienteRepo extends IGenericRepo<Cliente, Integer> {

    // Query derivada del nombre: Spring genera "order by idCliente asc".
    // Sin ORDER BY, PostgreSQL devuelve las filas en orden físico y un UPDATE mueve la fila al final
    List<Cliente> findAllByOrderByIdClienteAsc();
}
