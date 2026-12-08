package com.diegomb.service.impl;

import com.diegomb.exception.ModelNotFoundException;
import com.diegomb.model.Cliente;
//import com.diegomb.repo.ClienteRepoImpl;
import com.diegomb.repo.IClienteRepo;
import com.diegomb.repo.IGenericRepo;
import com.diegomb.service.IClienteService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ClienteServiceImpl extends CRUDImpl<Cliente, Integer> implements IClienteService {

    //@Autowired
    private final IClienteRepo repo;

    @Override
    protected IGenericRepo<Cliente, Integer> getRepo() {
        return repo;
    }

    // Ordenado por id: sin orden, el registro editado se iba al final del listado
    @Override
    public List<Cliente> findAll() throws Exception {
        return repo.findAllByOrderByIdClienteAsc();
    }
}
