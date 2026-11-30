package com.diegomb.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@Entity
@Table(name = "t_usuario")
public class Usuario {

    @Id // Id asignado a mano (sin @GeneratedValue)
    @EqualsAndHashCode.Include
    private Integer idUsuario;

    @Column(nullable = false, length = 50, unique = true)
    private String nombreUsuario;
    @Column(nullable = false, length = 60)
    private String contrasenaHash; // Hash BCrypt
    @Column(nullable = false, length = 100, unique = true)
    private String correoElectronico;
    @Column(nullable = false)
    private boolean habilitado;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(name = "t_usuario_rol",
            joinColumns = @JoinColumn(name = "id_usuario", referencedColumnName = "idUsuario"),
            inverseJoinColumns = @JoinColumn(name = "id_rol", referencedColumnName = "idRol"),
            foreignKey = @ForeignKey(name = "fk_usuario_rol_usuario"),
            inverseForeignKey = @ForeignKey(name = "fk_usuario_rol_rol"),
            uniqueConstraints = @UniqueConstraint(name = "uk_usuario_rol",
                    columnNames = {"id_usuario", "id_rol"}))
    private List<Rol> roles;

}
