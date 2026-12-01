package com.diegomb.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

// Entrada del POST. No lleva fechaReserva (la asigna el servidor) ni idUsuario (sale de configuración)
@Data
@AllArgsConstructor
@NoArgsConstructor
public class ReservaDTO {

    @NotNull(message = "{reserva.cliente.notnull}")
    private Integer idCliente;
    @NotEmpty(message = "{reserva.detalle.notempty}")
    @Size(max = 10, message = "{reserva.detalle.size}")
    @Valid
    private List<DetalleReservaDTO> detalle;
}
