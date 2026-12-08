package com.diegomb.repo;

import com.diegomb.model.Reserva;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

// No se hace join fetch de usuario.roles (List EAGER): dos bags en una consulta lanzan MultipleBagFetchException
public interface IReservaRepo extends IGenericRepo<Reserva, Integer> {

    @Override
    @Query("select distinct r from Reserva r left join fetch r.detalleReserva d left join fetch d.libro " +
            "order by r.fechaReserva desc, r.idReserva desc")
    List<Reserva> findAll();

    @Override
    @Query("select distinct r from Reserva r left join fetch r.detalleReserva d left join fetch d.libro " +
            "where r.idReserva = :id")
    Optional<Reserva> findById(@Param("id") Integer id);

    @Query("select distinct r from Reserva r left join fetch r.detalleReserva d left join fetch d.libro " +
            "where r.cliente.idCliente = :idCliente order by r.fechaReserva desc, r.idReserva desc")
    List<Reserva> findByCliente(@Param("idCliente") Integer idCliente);

    // Rango semiabierto [desde, hasta): el service pasa hasta = último día + 1 a las 00:00
    @Query("select distinct r from Reserva r left join fetch r.detalleReserva d left join fetch d.libro " +
            "where r.fechaReserva >= :desde and r.fechaReserva < :hasta " +
            "order by r.fechaReserva desc, r.idReserva desc")
    List<Reserva> searchByDates(@Param("desde") LocalDateTime desde, @Param("hasta") LocalDateTime hasta);

    // El filtro va en un exists y no sobre el join fetch: así cada reserva sale con TODOS sus libros.
    // Un parámetro null hace falsa su condición; el ISBN se compara sin guiones ni espacios
    @Query("select distinct r from Reserva r left join fetch r.detalleReserva d left join fetch d.libro " +
            "where exists (select d2.idDetalle from DetalleReserva d2 where d2.reserva = r and " +
            "(replace(replace(d2.libro.isbn, '-', ''), ' ', '') = :isbn " +
            "or lower(d2.libro.titulo) like lower(concat('%', :titulo, '%')) " +
            "or lower(d2.libro.autor) like lower(concat('%', :autor, '%')))) " +
            "order by r.fechaReserva desc, r.idReserva desc")
    List<Reserva> searchByLibro(@Param("isbn") String isbn, @Param("titulo") String titulo,
                                @Param("autor") String autor);
}
