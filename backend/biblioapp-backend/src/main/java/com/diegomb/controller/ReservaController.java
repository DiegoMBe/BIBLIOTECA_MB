package com.diegomb.controller;

import com.diegomb.dto.ConsultaReservaDTO;
import com.diegomb.dto.ReservaDTO;
import com.diegomb.model.Reserva;
import com.diegomb.service.IReservaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.hateoas.EntityModel;
import org.springframework.hateoas.server.mvc.WebMvcLinkBuilder;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.time.LocalDate;
import java.util.List;

import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.linkTo;
import static org.springframework.hateoas.server.mvc.WebMvcLinkBuilder.methodOn;

@RestController
@RequestMapping("/v1/reservas")
@RequiredArgsConstructor
public class ReservaController {

    private final IReservaService service;

    @GetMapping
    public ResponseEntity<List<ConsultaReservaDTO>> findAll() throws Exception {
        List<ConsultaReservaDTO> list = service.findAll().stream().map(this::convertToConsultaDto).toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ConsultaReservaDTO> findById(@PathVariable Integer id) throws Exception {
        return ResponseEntity.ok(this.convertToConsultaDto(service.findById(id)));
    }

    @GetMapping("/cliente/{idCliente}")
    public ResponseEntity<List<ConsultaReservaDTO>> findByCliente(@PathVariable Integer idCliente) throws Exception {
        List<ConsultaReservaDTO> list = service.findByCliente(idCliente).stream().map(this::convertToConsultaDto).toList();
        return ResponseEntity.ok(list);
    }

    // Fechas sin hora (yyyy-MM-dd), ambos días incluidos. Se puede enviar solo una (desde o hasta), no ninguna.
    // Un formato inválido da 400 (MethodArgumentTypeMismatchException)
    @GetMapping("/search/dates")
    public ResponseEntity<List<ConsultaReservaDTO>> searchByDates(
            @RequestParam(value = "date1", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date1,
            @RequestParam(value = "date2", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date2) throws Exception {
        List<ConsultaReservaDTO> list = service.searchByDates(date1, date2).stream().map(this::convertToConsultaDto).toList();
        return ResponseEntity.ok(list);
    }

    // POST con cuerpo: isbn exacto O titulo parcial O autor parcial. Sin @Valid: valida el service
    @PostMapping("/search/libro")
    public ResponseEntity<List<ConsultaReservaDTO>> searchByLibro(@RequestBody FilterReservaDTO filterDTO) throws Exception {
        List<ConsultaReservaDTO> list = service.searchByLibro(filterDTO.isbn(), filterDTO.titulo(), filterDTO.autor())
                .stream().map(this::convertToConsultaDto).toList();
        return ResponseEntity.ok(list);
    }

    // Filtro de la búsqueda por libro: solo lo usa este endpoint, por eso no va en el paquete dto
    public record FilterReservaDTO(String isbn, String titulo, String autor) {
    }

    @PostMapping
    public ResponseEntity<Void> save(@Valid @RequestBody ReservaDTO dto) throws Exception {
        Reserva obj = service.saveTransactional(dto);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(obj.getIdReserva()).toUri();
        return ResponseEntity.created(location).build();
    }

    @GetMapping("/hateoas/{id}")
    public EntityModel<ConsultaReservaDTO> findByIdHateoas(@PathVariable Integer id) throws Exception {
        ConsultaReservaDTO dto = this.convertToConsultaDto(service.findById(id));

        EntityModel<ConsultaReservaDTO> entityModel = EntityModel.of(dto);
        WebMvcLinkBuilder link1 = linkTo(methodOn(ReservaController.class).findById(id));
        WebMvcLinkBuilder link2 = linkTo(methodOn(ReservaController.class).findAll());
        WebMvcLinkBuilder link3 = linkTo(methodOn(ReservaController.class).findByCliente(dto.getIdCliente()));
        WebMvcLinkBuilder link4 = linkTo(methodOn(LanguageController.class).changeLanguage("ES"));

        entityModel.add(link1.withRel("reserva-self-info"));
        entityModel.add(link2.withRel("all-reservas"));
        entityModel.add(link3.withRel("reservas-cliente"));
        entityModel.add(link4.withRel("change-language-ES"));

        return entityModel;
    }

    // Conversión explícita (sin ModelMapper): los campos no coinciden entre entidad y DTO
    private ConsultaReservaDTO convertToConsultaDto(Reserva reserva) {
        List<ConsultaReservaDTO.LibroReservado> libros = reserva.getDetalleReserva().stream()
                .map(d -> new ConsultaReservaDTO.LibroReservado(
                        d.getLibro().getIdLibro(),
                        d.getLibro().getTitulo(),
                        d.getLibro().getAutor(),
                        d.getLibro().getIsbn(),
                        d.getLibro().getFotoUrl()))
                .toList();
        return new ConsultaReservaDTO(
                reserva.getIdReserva(),
                reserva.getFechaReserva(),
                reserva.getCliente().getIdCliente(),
                reserva.getCliente().getNombres() + " " + reserva.getCliente().getApellidos(),
                libros);
    }
}
