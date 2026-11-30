package com.diegomb.exception;

import java.time.LocalDateTime;

// La naturaleza de un record, se presta para el CustomErrorTemplate, ya que es una salida final que no cambia su valor
public record CustomErrorTemplate(
        LocalDateTime datetime,
        String message,
        String details
) {
}
