package com.diegomb.service;

import com.diegomb.model.Categoria;
//import com.diegomb.repo.CategoriaRepoImpl;
import com.diegomb.repo.ICategoriaRepo;
import lombok.AllArgsConstructor;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service // Se esterotipe porque la va a utilizar en otro lado.
//@AllArgsConstructor
@RequiredArgsConstructor // Generar construcción sólo a los marcados con final
//@NoArgsConstructor
public class CategoriaServiceImpl implements ICategoriaService {

    //@Autowired // Pide a Spring que inyecte aquí un bean que implemente ICategoriaRepo (ej. CategoriaRepoImpl). Si no hay ninguno, la app no arranca (NoSuchBeanDefinitionException).
    private final ICategoriaRepo repo; // Por: CategoriaRepoImpl, 'final' para hacer que haga la inyección a este.
    //private String text;
    //private final double PI = 3.14;

    /*public CategoriaServiceImpl(ICategoriaRepo repo) {
        this.repo = repo;
    }*/

    @Override
    public Categoria validAndGetCategoria(Integer id){
        //repo = new CategoriaRepo();
        if(id==null){
            throw new RuntimeException("El id del examen es obligatorio");
        }else{
            return repo.findById(id);
        }
    }
}
