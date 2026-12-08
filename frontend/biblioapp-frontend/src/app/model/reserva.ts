// Cuerpo del POST /v1/reservas (ReservaDTO del backend). La fecha y el usuario los pone el servidor
export class Reserva {
  idCliente: number;
  detalle: DetalleReserva[];
}

export class DetalleReserva {
  idLibro: number;
}
