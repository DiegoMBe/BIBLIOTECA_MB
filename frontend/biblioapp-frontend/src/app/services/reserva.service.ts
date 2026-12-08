import { HttpParams, HttpResourceRequest } from '@angular/common/http';
import { Service } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { ConsultaReserva } from '../model/consulta-reserva';
import { FilterReserva } from '../model/filter-reserva';
import { Reserva } from '../model/reserva';
import { GenericService } from './generic.service';

// save() registra la reserva (wizard). Los GET de /v1/reservas devuelven ConsultaReservaDTO, no Reserva:
// por eso las búsquedas tienen sus propios métodos y no usan findAll/findById heredados
@Service()
export class ReservaService extends GenericService<Reserva> {
  protected override url: string = `${environment.HOST}/v1/reservas`;

  // POST porque lleva un objeto filtro (httpResource solo sirve para lecturas GET)
  searchByLibro(filter: FilterReserva) {
    return this.http.post<ConsultaReserva[]>(`${this.url}/search/libro`, filter);
  }

  // Requests para el httpResource de SearchStore (las búsquedas GET)
  // Todas las reservas (pestaña Todas), de la más reciente a la más antigua
  allRequest(): HttpResourceRequest {
    return { url: this.url };
  }

  byIdRequest(idReserva: number): HttpResourceRequest {
    return { url: `${this.url}/${idReserva}` };
  }

  byClienteRequest(idCliente: number): HttpResourceRequest {
    return { url: `${this.url}/cliente/${idCliente}` };
  }

  // Fechas en formato yyyy-MM-dd; el backend incluye los días completos. Puede faltar una de las dos
  // (solo desde = de ahí en adelante; solo hasta = de ahí hacia atrás): la que falta no se envía
  byDatesRequest(date1: string | null, date2: string | null): HttpResourceRequest {
    let params = new HttpParams();
    if (date1) params = params.set('date1', date1);
    if (date2) params = params.set('date2', date2);
    return { url: `${this.url}/search/dates`, params };
  }
}
