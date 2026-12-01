package com.diegomb.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class UsuarioDTO {

    // Obligatorio en el POST (id asignado a mano, se valida en el service); en el PUT viene del path
    private Integer idUsuario;
    @NotBlank
    @Size(max = 50)
    private String nombreUsuario;
    // Mismo nombre que la entidad (snake_case) para que el JSON y ModelMapper lo usen tal cual
    @NotBlank
    @Size(max = 40)
    private String supabase_user_id;
    @NotBlank
    @Email
    @Size(max = 100)
    private String correoElectronico;
    @NotNull
    private Boolean habilitado;
}
