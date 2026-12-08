package com.diegomb.service.impl;

import com.diegomb.exception.ModelNotFoundException;
import com.diegomb.model.Categoria;
//import com.diegomb.repo.CategoriaRepoImpl;
import com.diegomb.repo.ICategoriaRepo;
import com.diegomb.repo.IGenericRepo;
import com.diegomb.service.ICategoriaService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service // Se esterotipa porque la va a utilizar en otro lado.
//@AllArgsConstructor
@RequiredArgsConstructor // Generar construcción solo a los marcados con final
//@NoArgsConstructor
public class CategoriaServiceImpl extends CRUDImpl<Categoria, Integer> implements ICategoriaService {

    //@Autowired // Pide a Spring que inyecte aquí un bean que implemente ICategoriaRepo (ej. CategoriaRepoImpl). Si no hay ninguno, la app no arranca (NoSuchBeanDefinitionException).
    private final ICategoriaRepo repo; // Por: CategoriaRepoImpl, 'final' para hacer que haga la inyección a este.

    @Override
    protected IGenericRepo<Categoria, Integer> getRepo() {
        return repo;
    }

    // Ordenado por id: sin orden, el registro editado se iba al final del listado
    @Override
    public List<Categoria> findAll() throws Exception {
        return repo.findAllByOrderByIdCategoriaAsc();
    }

    // Aquí ya no son necesario por el extends CRUDImpl<Categoria, Integer>
    /*@Override
    public Categoria save(Categoria categoria) throws Exception {
        return repo.save(categoria);
    }

    @Override
    public Categoria update(Integer id, Categoria categoria) throws Exception {
        // VALIDA POR ID
        var _ = this.findById(id);
        return repo.save(categoria);
    }

    @Override
    public List<Categoria> findAll() throws Exception {
        return repo.findAll();
    }

    @Override
    public Categoria findById(Integer id) throws Exception {
        // orElseThrow: A partir de java 10.
        return repo.findById(id).orElseThrow(() -> new ModelNotFoundException("ID NOT FOUND: "+id)); // Supplier: Es una interface funcional que te permite crear una expresion lambda a partir de esa interfaz
    }

    @Override
    public void delete(Integer id) throws Exception {
        var _ = this.findById(id); // var _: Variables anonimas.
        repo.deleteById(id);
    }*/

    //private String text;
    //private final double PI = 3.14;

    /*public CategoriaServiceImpl(ICategoriaRepo repo) {
        this.repo = repo;
    }*/

    /*@Override
    public Categoria validAndGetCategoria(Integer id){
        //repo = new CategoriaRepo();
        if(id==null){
            throw new RuntimeException("El id del examen es obligatorio");
        }else{
            return repo.findById(id);
        }
    }*/
}
