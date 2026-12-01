package com.diegomb.repo;

import com.diegomb.model.Libro;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ILibroRepo extends IGenericRepo<Libro, Integer> {

    // Descuento atómico: devuelve 0 si ya no quedan ejemplares (evita contadores negativos con reservas simultáneas)
    @Modifying
    @Query("update Libro l set l.disponible = l.disponible - 1 where l.idLibro = :id and l.disponible > 0")
    int descontarEjemplar(@Param("id") Integer id);
}
