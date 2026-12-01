package com.diegomb.controller;

import com.diegomb.dto.ClienteDTO;
import com.diegomb.model.Cliente;
import com.diegomb.service.IClienteService;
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
@RequestMapping("/v1/clientes")
@RequiredArgsConstructor
public class ClienteController {

    private final IClienteService service;
    private final ModelMapper defaultMapper;

    @GetMapping
    public ResponseEntity<List<ClienteDTO>> findAll() throws Exception {
        List<ClienteDTO> list = service.findAll().stream().map(this::convertToDto).toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ClienteDTO> findById(@PathVariable Integer id) throws Exception {
        Cliente cliente = service.findById(id);
        return ResponseEntity.ok(this.convertToDto(cliente));
    }

    @PostMapping
    public ResponseEntity<ClienteDTO> save(@Valid @RequestBody ClienteDTO dto) throws Exception {
        Cliente cliente = this.convertToEntity(dto);
        Cliente obj = service.save(cliente);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(obj.getIdCliente()).toUri();
        return ResponseEntity.created(location).build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<ClienteDTO> update(@PathVariable Integer id, @Valid @RequestBody ClienteDTO dto) throws Exception {
        Cliente obj = service.update(id, this.convertToEntity(dto));
        return ResponseEntity.ok(this.convertToDto(obj));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) throws Exception {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/hateoas/{id}")
    public EntityModel<ClienteDTO> findByIdHateoas(@PathVariable Integer id) throws Exception {
        Cliente obj = service.findById(id);
        ClienteDTO dto = this.convertToDto(obj);

        EntityModel<ClienteDTO> entityModel = EntityModel.of(dto);
        WebMvcLinkBuilder link1 = linkTo(methodOn(ClienteController.class).findById(id));
        WebMvcLinkBuilder link2 = linkTo(methodOn(ClienteController.class).findAll());
        WebMvcLinkBuilder link3 = linkTo(methodOn(LanguageController.class).changeLanguage("ES"));

        entityModel.add(link1.withRel("cliente-self-info"));
        entityModel.add(link2.withRel("all-clientes"));
        entityModel.add(link3.withRel("change-language-ES"));

        return entityModel;
    }

    private Cliente convertToEntity(ClienteDTO dto) {
        return defaultMapper.map(dto, Cliente.class);
    }

    private ClienteDTO convertToDto(Cliente cliente) {
        return defaultMapper.map(cliente, ClienteDTO.class);
    }
}
