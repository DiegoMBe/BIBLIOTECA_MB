package com.diegomb.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.persistence.Column;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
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
    @NotBlank(message = "{libro.titulo.notblank}")
    @Size(max = 255, message = "{libro.titulo.size}")
    private String tituloLibro;
    @NotNull
    @NotBlank(message = "{libro.autor.notblank}")
    @Size(max = 150, message = "{libro.autor.size}")
    private String nombreCompletoAutor;
    @NotNull
    // 10 o 13 caracteres sin contar guiones; la X solo vale al final de los de 10
    @Pattern(regexp = "^(?:(?:\\d-?){9}[\\dX]|(?:\\d-?){12}\\d)$", message = "{libro.isbn.pattern}")
    @Size(max = 17, message = "{libro.isbn.size}")
    private String isbnLibro;

    @Size(max = 250, message = "{libro.foto.size}")
    private String foto;
    @Min(value = 0, message = "{libro.disponible.min}")
    private Integer disponible; // Ejemplares; si no viene, el service decide (POST: 10, PUT: conserva)
}
