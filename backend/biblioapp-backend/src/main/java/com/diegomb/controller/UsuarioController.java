package com.diegomb.controller;

import com.diegomb.dto.UsuarioDTO;
import com.diegomb.model.Usuario;
import com.diegomb.service.IUsuarioService;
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

@RestController
@RequestMapping("/v1/usuarios")
@RequiredArgsConstructor
public class UsuarioController {

    private final IUsuarioService service;
    private final ModelMapper defaultMapper;

    @GetMapping
    public ResponseEntity<List<UsuarioDTO>> findAll() throws Exception {
        List<UsuarioDTO> list = service.findAll().stream().map(this::convertToDto).toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<UsuarioDTO> findById(@PathVariable Integer id) throws Exception {
        Usuario usuario = service.findById(id);
        return ResponseEntity.ok(this.convertToDto(usuario));
    }

    @PostMapping
    public ResponseEntity<UsuarioDTO> save(@Valid @RequestBody UsuarioDTO dto) throws Exception {
        Usuario usuario = this.convertToEntity(dto);
        Usuario obj = service.save(usuario);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(obj.getIdUsuario()).toUri();
        return ResponseEntity.created(location).build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<UsuarioDTO> update(@PathVariable Integer id, @Valid @RequestBody UsuarioDTO dto) throws Exception {
        Usuario obj = service.update(id, this.convertToEntity(dto));
        return ResponseEntity.ok(this.convertToDto(obj));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) throws Exception {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/hateoas/{id}")
    public EntityModel<UsuarioDTO> findByIdHateoas(@PathVariable Integer id) throws Exception {
        Usuario obj = service.findById(id);
        UsuarioDTO dto = this.convertToDto(obj);

        EntityModel<UsuarioDTO> entityModel = EntityModel.of(dto);
        WebMvcLinkBuilder link1 = linkTo(methodOn(UsuarioController.class).findById(id));
        WebMvcLinkBuilder link2 = linkTo(methodOn(UsuarioController.class).findAll());
        WebMvcLinkBuilder link3 = linkTo(methodOn(LanguageController.class).changeLanguage("ES"));

        entityModel.add(link1.withRel("usuario-self-info"));
        entityModel.add(link2.withRel("all-usuarios"));
        entityModel.add(link3.withRel("change-language-ES"));

        return entityModel;
    }

    private Usuario convertToEntity(UsuarioDTO dto) {
        return defaultMapper.map(dto, Usuario.class);
    }

    private UsuarioDTO convertToDto(Usuario usuario) {
        return defaultMapper.map(usuario, UsuarioDTO.class);
    }
}
