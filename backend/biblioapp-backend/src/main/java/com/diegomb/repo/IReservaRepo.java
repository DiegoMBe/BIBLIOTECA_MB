package com.diegomb.repo;

import com.diegomb.model.Reserva;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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
}
