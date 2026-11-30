package com.diegomb.service;

import com.diegomb.model.Categoria;
import java.util.List;

public interface ICategoriaService {

    //Categoria validAndGetCategoria(Integer id);

    Categoria save(Categoria categoria) throws Exception;
    Categoria update(Integer id, Categoria categoria) throws Exception;
    List<Categoria> findAll() throws Exception;
    Categoria findById(Integer id) throws Exception;
    void delete(Integer id) throws Exception;

}
