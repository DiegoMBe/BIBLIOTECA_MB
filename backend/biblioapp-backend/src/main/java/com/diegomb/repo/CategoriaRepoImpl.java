package com.diegomb.repo;

import com.diegomb.model.Categoria;
import org.springframework.stereotype.Repository;

// Spring IoC Container / bean = instancia = singleton
//@Repository // Estereotipos de Spring: Iteración con 'BD': Querys, Inserts, Deletes, etc.
//@Service // Estereotipos de Spring: Lógica de negocio, validaciones o reglas.
//@Component // Estereotipos de Spring: Utilitarios, Conversores, Transformadore de algo, AI: Tooling
//@Controller // Estereotipos de Spring: Para interacción cliente JSP y TimeMyLife, no confundir con @RestController
public class CategoriaRepoImpl {//implements ICategoriaRepo{

    /*@Override // Necesario sólo para legibilidad, no es obligatorio.
    public Categoria findById(Integer idCategoria){
        return new Categoria(idCategoria, "Nombre de categoria", "Descripción de categoria", true);
    }*/
}
