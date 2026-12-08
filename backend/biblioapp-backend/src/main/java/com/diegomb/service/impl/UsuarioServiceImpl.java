package com.diegomb.service.impl;

import com.diegomb.exception.ModelConflictException;
import com.diegomb.exception.ModelValidationException;
import com.diegomb.model.Usuario;
import com.diegomb.repo.IGenericRepo;
import com.diegomb.repo.IUsuarioRepo;
import com.diegomb.service.IUsuarioService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UsuarioServiceImpl extends CRUDImpl<Usuario, Integer> implements IUsuarioService {

    private final IUsuarioRepo repo;

    @Override
    protected IGenericRepo<Usuario, Integer> getRepo() {
        return repo;
    }

    // Ordenado por id: sin orden, el registro editado se iba al final del listado
    @Override
    public List<Usuario> findAll() throws Exception {
        return repo.findAllByOrderByIdUsuarioAsc();
    }

    // El id se asigna a mano: save con un id existente haría merge y sobrescribiría al usuario
    @Override
    public Usuario save(Usuario usuario) throws Exception {
        if (usuario.getIdUsuario() == null) {
            throw new ModelValidationException("ID IS REQUIRED");
        }
        if (repo.existsById(usuario.getIdUsuario())) {
            throw new ModelConflictException("ID ALREADY EXISTS: " + usuario.getIdUsuario());
        }
        return super.save(usuario);
    }

    // El DTO no trae roles: se conservan los que el usuario ya tiene en BD para que el PUT no los borre
    @Override
    public Usuario update(Integer id, Usuario usuario) throws Exception {
        Usuario existente = this.findById(id);
        if (usuario.getRoles() == null) {
            usuario.setRoles(existente.getRoles());
        }
        return super.update(id, usuario);
    }
}
