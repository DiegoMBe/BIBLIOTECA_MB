package com.diegomb.repo;

import com.diegomb.model.Cliente;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IClienteRepo extends IGenericRepo<Cliente, Integer> {

}
