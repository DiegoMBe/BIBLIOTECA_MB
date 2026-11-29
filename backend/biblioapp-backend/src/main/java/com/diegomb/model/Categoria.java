package com.diegomb.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;

@Data // Equivalente a Getter, Setter, ToString, EqualsAndHashCode
@NoArgsConstructor // Constructor vacío, requerido por JPA
@AllArgsConstructor // Constructor lleno con todos los parámetros
@EqualsAndHashCode(onlyExplicitlyIncluded = true) // Para comparar por el valor que tiene el objeto y no por referencia de memoria y solo los incluidos
@Entity // JPA: Para representar una tabla de BD
@Table(name = "t_categoria")
public class Categoria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // Generación del ID en automático
    @EqualsAndHashCode.Include // Será el criterio de comparación
    private Integer idCategoria;
    @Column(nullable = false, length = 50)
    private String nombre;
    @Column(nullable = false, length = 150)
    private String descripcion;
    @Column(nullable = false)
    private Boolean estado = true; // true = activo, false = inactivo

}
