package com.diegomb.controller;

import com.diegomb.model.Categoria;
import com.diegomb.service.ICategoriaService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController // Para que asuma implicitamente @Controller + @ResponseBody y develva un JSON
@RequestMapping("/v1/categorias")
//@AllArgsConstructor
@RequiredArgsConstructor
public class CategoriaController {

    //@Autowired
    private final ICategoriaService service; // Por: CategoriaServiceImpl

    @GetMapping
    public ResponseEntity<List<Categoria>> findAll() throws Exception{
        List<Categoria> list = service.findAll();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Categoria> findAllById(@PathVariable Integer id) throws Exception{
        Categoria obj = service.findById(id);
        return ResponseEntity.ok(obj);
    }

    @PostMapping
    public ResponseEntity<Categoria> save(@RequestBody Categoria categoria) throws Exception{
        Categoria obj = service.save(categoria);
        // Richardson Maturity Model: localhost:9696/v1/categorias/6
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(obj.getIdCategoria()).toUri();
        return ResponseEntity.created(location).build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<Categoria> update(@PathVariable Integer id, @RequestBody Categoria categoria) throws Exception{
        Categoria obj = service.update(id, categoria);
        return ResponseEntity.ok(obj);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Categoria> delete(@PathVariable Integer id) throws Exception{
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    /*public CategoriaController(ICategoriaService service) {
        this.service = service;
    }*/

    /*@GetMapping
    public Categoria getCategoria(){
        //service = new CategoriaService();
        return service.validAndGetCategoria(1);
    }*/
}
