package com.diegomb.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

// Vista de lectura: no es una entidad JPA y no crea ninguna tabla
@Data
@AllArgsConstructor
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ConsultaReservaDTO {

    private Integer idReserva;
    private LocalDateTime fechaReserva;
    private Integer idCliente;
    private String cliente; // nombres + apellidos
    private List<LibroReservado> libros;

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class LibroReservado {
        private Integer idLibro;
        private String titulo;
        private String autor;
        private String isbn;
        private String foto; // URL de la portada; se omite si el libro no tiene
    }
}
