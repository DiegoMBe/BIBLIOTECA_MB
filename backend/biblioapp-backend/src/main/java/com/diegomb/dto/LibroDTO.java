package com.diegomb.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.persistence.Column;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class LibroDTO {

    private Integer idLibro;
    @NotNull
    private Integer idCategoria;
    @NotNull
    private String tituloLibro;
    @NotNull
    private String nombreCompletoAutor;
    @NotNull
    private String isbnLibro;

    private String foto;
    @NotNull
    private Boolean disponible = true;
}
