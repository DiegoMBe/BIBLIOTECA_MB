package com.diegomb.service;

import com.diegomb.dto.ReservaDTO;
import com.diegomb.model.Reserva;

import java.time.LocalDate;
import java.util.List;

public interface IReservaService extends ICRUD<Reserva, Integer> {

    Reserva saveTransactional(ReservaDTO dto) throws Exception;

    List<Reserva> findByCliente(Integer idCliente) throws Exception;

    List<Reserva> searchByDates(LocalDate date1, LocalDate date2) throws Exception;

    List<Reserva> searchByLibro(String isbn, String titulo, String autor) throws Exception;
}
