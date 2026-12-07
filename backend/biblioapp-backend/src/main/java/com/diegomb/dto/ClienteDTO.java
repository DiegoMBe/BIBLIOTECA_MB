package com.diegomb.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.Email;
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
public class ClienteDTO {

    private Integer idCliente;
    @NotNull
    @NotBlank(message = "{cliente.nombres.notblank}")
    @Size(min = 3, max = 100, message = "{cliente.nombres.size}")
    private String nombres;
    @NotNull
    @NotBlank(message = "{cliente.apellidos.notblank}")
    @Size(min = 3, max = 100, message = "{cliente.apellidos.size}")
    private String apellidos;
    @NotNull
    @Pattern(regexp = "^\\d{10}$", message = "{cliente.cedula.pattern}")
    private String cedula;
    @NotNull
    @Email(message = "{cliente.email.invalid}")
    @Pattern(regexp = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$", message = "{cliente.email.invalid}")
    @Size(max = 100, message = "{cliente.email.size}")
    private String email;
}
