package com.diegomb.controller;

import com.diegomb.dto.LibroDTO;
import com.diegomb.model.Libro;
import com.diegomb.service.ILibroService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.springframework.hateoas.EntityModel;
import org.springframework.hateoas.server.mvc.WebMvcLinkBuilder;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.linkTo;
import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.methodOn;

@RestController
@RequestMapping("/v1/libros")
@RequiredArgsConstructor
public class LibroController {

    private final ILibroService service;
    private final ModelMapper libroMapper;

    @GetMapping
    public ResponseEntity<List<LibroDTO>> findAll() throws Exception {
        List<LibroDTO> list = service.findAll().stream().map(this::convertToDto).toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<LibroDTO> findById(@PathVariable Integer id) throws Exception {
        Libro libro = service.findById(id);
        return ResponseEntity.ok(this.convertToDto(libro));
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<LibroDTO> save(@Valid @RequestBody LibroDTO dto) throws Exception {
        Libro libro = this.convertToEntity(dto);
        Libro obj = service.save(libro);
        return this.created(obj);
    }

    // Misma ruta que save: Spring elige el método según el Content-Type de la petición
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<LibroDTO> saveWithPhoto(@Valid @RequestPart("libro") LibroDTO dto,
                                                  @RequestPart(value = "file", required = false) MultipartFile file) throws Exception {
        Libro obj = service.saveWithPhoto(this.convertToEntity(dto), file);
        return this.created(obj);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<LibroDTO> update(@PathVariable Integer id, @Valid @RequestBody LibroDTO dto) throws Exception {
        Libro obj = service.update(id, this.convertToEntity(dto));
        return ResponseEntity.ok(this.convertToDto(obj));
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<LibroDTO> updateWithPhoto(@PathVariable Integer id,
                                                    @Valid @RequestPart("libro") LibroDTO dto,
                                                    @RequestPart(value = "file", required = false) MultipartFile file) throws Exception {
        Libro obj = service.updateWithPhoto(id, this.convertToEntity(dto), file);
        return ResponseEntity.ok(this.convertToDto(obj));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) throws Exception {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/hateoas/{id}")
    public EntityModel<LibroDTO> findByIdHateoas(@PathVariable Integer id) throws Exception {
        Libro obj = service.findById(id);
        LibroDTO dto = this.convertToDto(obj);

        EntityModel<LibroDTO> entityModel = EntityModel.of(dto);
        WebMvcLinkBuilder link1 = linkTo(methodOn(LibroController.class).findById(id));
        WebMvcLinkBuilder link2 = linkTo(methodOn(LibroController.class).findAll());
        WebMvcLinkBuilder link3 = linkTo(methodOn(LanguageController.class).changeLanguage("ES"));

        entityModel.add(link1.withRel("libro-self-info"));
        entityModel.add(link2.withRel("all-libros"));
        entityModel.add(link3.withRel("change-language-ES"));

        return entityModel;
    }

    private ResponseEntity<LibroDTO> created(Libro obj) {
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(obj.getIdLibro()).toUri();
        return ResponseEntity.created(location).build();
    }

    private Libro convertToEntity(LibroDTO dto) {
        return libroMapper.map(dto, Libro.class);
    }

    private LibroDTO convertToDto(Libro libro) {
        return libroMapper.map(libro, LibroDTO.class);
    }
}
