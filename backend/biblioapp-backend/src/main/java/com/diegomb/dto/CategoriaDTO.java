package com.diegomb.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class CategoriaDTO {

    private Integer idCategoria;
    @NotNull // Si o si debes enviarlo
    //@NotEmpty // No debe estar vacío
    //@NotBlank // Valida que no este en blanco
    @Size(min = 3, max = 50, message = "{name.size}") // Valida cantidad de caracteres
    private String nombreCategoria;
    @NotNull
    @Size(min = 15, max = 150, message = "{description.size}")
    private String descripcionCategoria;
    private Boolean estadoCategoria = true;

    /*@Max(100) // Para numeros
    private int age;
    @Min(1) // Para numeros
    private int age2;
    @Past // Para fechas anteriores
    @Future // Para fechas posteriores
    @Positive // Para numeros positivos
    @Negative // Para numeros negativos
    @Email // Para correos
    private String email;
    @Pattern(regexp = "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$") // Para expresiones de tipo texto
    private String email2;*/
}
