package com.diegomb.service;

import com.diegomb.dto.ReservaDTO;
import com.diegomb.model.Reserva;

import java.util.List;

public interface IReservaService extends ICRUD<Reserva, Integer> {

    Reserva saveTransactional(ReservaDTO dto) throws Exception;

    List<Reserva> findByCliente(Integer idCliente) throws Exception;
}
