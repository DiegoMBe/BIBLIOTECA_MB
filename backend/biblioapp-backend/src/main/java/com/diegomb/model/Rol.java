package com.diegomb.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@Entity
@Table(name = "t_rol")
public class Rol {

    @Id // Id asignado a mano (sin @GeneratedValue)
    @EqualsAndHashCode.Include
    private Integer idRol;

    @Column(nullable = false, length = 30, unique = true)
    private String nombre;
    @Column(nullable = false, length = 150)
    private String descripcion;

}
