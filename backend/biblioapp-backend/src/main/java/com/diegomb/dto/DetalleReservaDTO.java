package com.diegomb.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class DetalleReservaDTO {

    @NotNull(message = "{reserva.libro.notnull}")
    private Integer idLibro;
}
