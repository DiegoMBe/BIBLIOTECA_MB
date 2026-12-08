// Respuesta de los GET y de las búsquedas de /v1/reservas (ConsultaReservaDTO del backend). Solo lectura
export class ConsultaReserva {
  idReserva: number;
  fechaReserva: string; // ISO sin zona, p. ej. 2026-12-01T10:15:30
  idCliente: number;
  cliente: string; // nombres + apellidos
  libros: LibroReservado[];
}

export class LibroReservado {
  idLibro: number;
  titulo: string;
  autor: string;
  isbn: string;
  foto?: string; // URL de la portada; la API la omite si el libro no tiene
}
