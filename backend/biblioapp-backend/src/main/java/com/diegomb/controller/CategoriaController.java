package com.diegomb.controller;

import com.diegomb.dto.CategoriaDTO;
import com.diegomb.model.Categoria;
import com.diegomb.service.ICategoriaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.springframework.hateoas.EntityModel;
import org.springframework.hateoas.server.mvc.WebMvcLinkBuilder;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.linkTo;
import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.methodOn;

@RestController // Para que asuma implicitamente @Controller + @ResponseBody y develva un JSON
@RequestMapping("/v1/categorias")
//@AllArgsConstructor
@RequiredArgsConstructor
public class CategoriaController {

    //@Autowired
    private final ICategoriaService service; // Por: CategoriaServiceImpl
    private final ModelMapper defaultMapper;

    @GetMapping
    public ResponseEntity<List<CategoriaDTO>> findAll() throws Exception{
        //ModelMapper mapper = new ModelMapper();
        //List<CategoriaDTO> list = service.findAll().stream().map(e -> mapper.map(e, CategoriaDTO.class)).toList();
        //List<CategoriaDTO> list = service.findAll().stream().map(e -> this.convertToDto(e)).toList();
        List<CategoriaDTO> list = service.findAll().stream().map(this::convertToDto).toList(); // A partir de Java 16 (toList) y los demás a partir de Java 8
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<CategoriaDTO> findById(@PathVariable Integer id) throws Exception{
        Categoria categoria = service.findById(id);
        //CategoriaDTO dto = mapper.map(categoria, CategoriaDTO.class);
        CategoriaDTO dto = this.convertToDto(categoria);
        return ResponseEntity.ok(dto);
    }

    @PostMapping
    public ResponseEntity<CategoriaDTO> save(@Valid @RequestBody CategoriaDTO dto) throws Exception{
        //Categoria categoria = mapper.map(dto, Categoria.class);
        Categoria categoria = this.convertToEntity(dto);
        Categoria obj = service.save(categoria);
        // Richardson Maturity Model: localhost:9696/v1/categorias/6
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(obj.getIdCategoria()).toUri();
        return ResponseEntity.created(location).build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<CategoriaDTO> update(@Valid @PathVariable Integer id, @Valid @RequestBody CategoriaDTO dto) throws Exception{
        //Categoria categoria = mapper.map(dto, Categoria.class);
        Categoria categoria = this.convertToEntity(dto);
        Categoria obj = service.update(id, categoria);
        CategoriaDTO categoriaDTO = defaultMapper.map(obj, CategoriaDTO.class);
        return ResponseEntity.ok(categoriaDTO);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) throws Exception{
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    /*@GetMapping("/hateoas/{id}")
    public EntityModel<CategoriaDTO> findByIdHateoas(@PathVariable Integer id) throws Exception {
        Categoria obj = service.findById(id);
        CategoriaDTO dto = this.convertToDto(obj);
        return EntityModel.of(dto);
    }*/
    // Tema documental y examenes de entrevista técnica.
    @GetMapping("/hateoas/{id}")
    public EntityModel<CategoriaDTO> findByIdHateoas(@PathVariable Integer id) throws Exception {
        Categoria obj = service.findById(id);
        CategoriaDTO dto = this.convertToDto(obj);

        EntityModel<CategoriaDTO> entityModel = EntityModel.of(dto);
        //localhost:9696/v1/categorias/1
        //var link1 = linkTo(methodOn(CategoriaController.class).findById(id)); // Java 10: Inferencias de tipos
        WebMvcLinkBuilder link1 = linkTo(methodOn(CategoriaController.class).findById(id));
        WebMvcLinkBuilder link2 = linkTo(methodOn(CategoriaController.class).findAll());
        WebMvcLinkBuilder link3 = linkTo(methodOn(LanguageController.class).changeLanguage("ES"));

        entityModel.add(link1.withRel("categoria-self-info"));
        entityModel.add(link2.withRel("all-categorias"));
        entityModel.add(link3.withRel("change-language-ES"));

        return entityModel;
    }

    private Categoria convertToEntity(CategoriaDTO dto) {
        return defaultMapper.map(dto, Categoria.class);
    }

    private CategoriaDTO convertToDto(Categoria categoria) {
        return defaultMapper.map(categoria, CategoriaDTO.class);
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
