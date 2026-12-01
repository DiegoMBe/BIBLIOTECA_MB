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
@Table(name = "t_libro")
public class Libro {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Integer idLibro;

    @Column(nullable = false, length = 255)
    private String titulo;
    @Column(nullable = false, length = 150)
    private String autor;
    @Column(nullable = false, length = 17)
    private String isbn;
    @Column(length = 250)
    private String fotoUrl; // Ruta o URL de la portada (opcional)
    @Column(nullable = false)
    private Integer disponible = 10; // Número de ejemplares disponibles

    @ManyToOne // FK
    @JoinColumn(name = "id_categoria", nullable = false, foreignKey = @ForeignKey(name = "fk_libro_categoria"))
    private Categoria categoria; //JPQL Java Persistence Query Language

}
