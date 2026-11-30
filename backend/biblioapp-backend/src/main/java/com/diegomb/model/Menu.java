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
@Table(name = "t_menu")
public class Menu {

    @Id // Id asignado a mano (sin @GeneratedValue)
    @EqualsAndHashCode.Include
    private Integer idMenu;

    @Column(nullable = false, length = 50)
    private String icono;
    @Column(nullable = false, length = 50)
    private String nombre;
    @Column(nullable = false, length = 100)
    private String ruta;

    @ManyToMany(fetch = FetchType.EAGER) // EAGER: Asociación de pocos datos, LAZY: Los roles estarían vacíos.
    @JoinTable(name = "t_menu_rol",
            joinColumns = @JoinColumn(name = "id_menu", referencedColumnName = "idMenu"),
            inverseJoinColumns = @JoinColumn(name = "id_rol", referencedColumnName = "idRol"),
            foreignKey = @ForeignKey(name = "fk_menu_rol_menu"),
            inverseForeignKey = @ForeignKey(name = "fk_menu_rol_rol"),
            uniqueConstraints = @UniqueConstraint(name = "uk_menu_rol",
                    columnNames = {"id_menu", "id_rol"}))
    private List<Rol> roles;

}
