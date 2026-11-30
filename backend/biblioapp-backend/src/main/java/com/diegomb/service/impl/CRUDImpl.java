package com.diegomb.service.impl;

import com.diegomb.exception.ModelNotFoundException;
import com.diegomb.repo.IGenericRepo;
import com.diegomb.service.ICRUD;

import java.util.List;

public abstract class CRUDImpl<T, ID> implements ICRUD<T, ID> {

    protected abstract IGenericRepo<T, ID> getRepo(); // Polimorfismo, método abstracto.

    @Override
    public T save(T t) throws Exception {
        return getRepo().save(t);
    }

    @Override
    public T update(ID id, T t) throws Exception {
        var _ = this.findById(id);
        return getRepo().save(t);
    }

    @Override
    public List<T> findAll() throws Exception {
        return getRepo().findAll();
    }

    @Override
    public T findById(ID id) throws Exception {
        // CAMBIAR NULL POR EXCEPCION LUEGO
        return getRepo().findById(id).orElseThrow(() -> new ModelNotFoundException("ID NOT FOUND: "+id));
    }

    @Override
    public void delete(ID id) throws Exception {
        var _ = this.findById(id);
        getRepo().deleteById(id);
    }
}
