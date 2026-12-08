package com.diegomb.repo;

import com.diegomb.model.Libro;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ILibroRepo extends IGenericRepo<Libro, Integer> {

    // Query derivada del nombre: Spring genera "order by idLibro asc".
    // Sin ORDER BY, PostgreSQL devuelve las filas en orden físico y un UPDATE mueve la fila al final
    List<Libro> findAllByOrderByIdLibroAsc();

    // Descuento atómico: devuelve 0 si ya no quedan ejemplares (evita contadores negativos con reservas simultáneas)
    @Modifying
    @Query("update Libro l set l.disponible = l.disponible - 1 where l.idLibro = :id and l.disponible > 0")
    int descontarEjemplar(@Param("id") Integer id);

    // Unicidad del ISBN: se comparan sin guiones el recibido (ya sin ellos) y los guardados
    @Query("select count(l) > 0 from Libro l where replace(l.isbn, '-', '') = :isbn")
    boolean existeIsbn(@Param("isbn") String isbnSinGuiones);

    // Igual que existeIsbn, pero sin contar al libro que se está editando
    @Query("select count(l) > 0 from Libro l where replace(l.isbn, '-', '') = :isbn and l.idLibro <> :id")
    boolean existeIsbnEnOtroLibro(@Param("isbn") String isbnSinGuiones, @Param("id") Integer id);
}
