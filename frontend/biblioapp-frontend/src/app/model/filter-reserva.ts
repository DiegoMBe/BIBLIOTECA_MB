// Cuerpo de POST /v1/reservas/search/libro: isbn exacto O titulo parcial O autor parcial.
// Los campos en blanco viajan como null (el backend ignora los null)
export class FilterReserva {
  constructor(
    public isbn: string | null,
    public titulo: string | null,
    public autor: string | null,
  ) {}
}
