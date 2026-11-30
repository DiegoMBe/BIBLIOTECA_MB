package com.diegomb.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class CategoriaDTO {

    private Integer idCategoria;
    private String nombreCategoria;
    private String descripcionCategoria;
    private Boolean estadoCategoria = true;
}
