import { HttpErrorResponse, httpResource, HttpResourceRequest } from '@angular/common/http';
import { computed, effect, inject, Service, signal, untracked } from '@angular/core';
import { finalize, Subscription } from 'rxjs';
import { ConsultaReserva } from '../model/consulta-reserva';
import { FilterReserva } from '../model/filter-reserva';
import { NotificationService } from '../services/notification.service';
import { ReservaService } from '../services/reserva.service';

// Para armar el aviso de un 404 según la búsqueda que lo produjo
type ModoGet =
  { tipo: 'id'; idReserva: number } | { tipo: 'cliente' } | { tipo: 'fechas' } | { tipo: 'todas' };

@Service({ autoProvided: false })
export class SearchStore {
  private readonly reservaService = inject(ReservaService);
  private readonly notificationService = inject(NotificationService);

  // Las búsquedas GET (N.º, cliente, fechas, todas) van por un único httpResource.
  // Mientras $getRequest sea undefined el recurso está inactivo y no hace ninguna petición
  private readonly $getRequest = signal<HttpResourceRequest | undefined>(undefined);
  private modoGet: ModoGet | null = null;

  readonly reservasResource = httpResource<ConsultaReserva[]>(() => this.$getRequest(), {
    // GET /v1/reservas/{id} devuelve un objeto: se normaliza a lista
    parse: (r) => (Array.isArray(r) ? r : [r]) as ConsultaReserva[],
  });

  // Una sola fuente para la tabla, la escriba la búsqueda que la escriba
  private readonly _reservaData = signal<ConsultaReserva[]>([]);
  readonly $reservaData = this._reservaData.asReadonly();

  // false hasta la primera búsqueda (para el mensaje "Elige un criterio...")
  private readonly _buscado = signal(false);
  readonly $buscado = this._buscado.asReadonly();

  // La búsqueda por libro es un POST: va por el service, fuera del httpResource
  private readonly $posting = signal(false);
  private postSub: Subscription | null = null;

  readonly $loading = computed(() => this.reservasResource.isLoading() || this.$posting());
  readonly $error = this.reservasResource.error;

  constructor() {
    // Copia el resultado del GET a la tabla
    effect(() => {
      if (!this.reservasResource.hasValue()) return;
      const data = this.reservasResource.value();
      untracked(() => this._reservaData.set(data));
    });

    // Con error, hasValue() es false y el effect anterior no copia nada: aquí se avisa
    // y, con 404, se vacía la tabla
    effect(() => {
      const error = this.reservasResource.error();
      if (!error) return;
      untracked(() => this.manejarError(error as HttpErrorResponse, this.modoGet));
    });
  }

  searchById(idReserva: number) {
    this.buscarGet(this.reservaService.byIdRequest(idReserva), { tipo: 'id', idReserva });
  }

  searchByCliente(idCliente: number) {
    this.buscarGet(this.reservaService.byClienteRequest(idCliente), { tipo: 'cliente' });
  }

  searchByDates(date1: string | null, date2: string | null) {
    this.buscarGet(this.reservaService.byDatesRequest(date1, date2), { tipo: 'fechas' });
  }

  searchAll() {
    this.buscarGet(this.reservaService.allRequest(), { tipo: 'todas' });
  }

  searchByLibro(filter: FilterReserva) {
    this.cancelarPost();
    // El recurso queda inactivo (cancela lo que tenga en curso): su respuesta ya no pisa esta
    this.$getRequest.set(undefined);
    this.modoGet = null;
    this._buscado.set(true);
    this.$posting.set(true);
    this.postSub = this.reservaService
      .searchByLibro(filter)
      .pipe(finalize(() => this.$posting.set(false)))
      .subscribe({
        next: (data) => this._reservaData.set(data),
        error: (error: HttpErrorResponse) => this.manejarError(error, null),
      });
  }

  clear() {
    this.cancelarPost();
    this.$getRequest.set(undefined);
    this.modoGet = null;
    this._reservaData.set([]);
    this._buscado.set(false);
  }

  private buscarGet(request: HttpResourceRequest, modo: ModoGet) {
    this.cancelarPost();
    this.modoGet = modo;
    this._buscado.set(true);
    const anterior = this.$getRequest();
    if (anterior && mismoRequest(anterior, request)) {
      // Misma búsqueda que la anterior: se vuelve a pedir explícitamente
      this.reservasResource.reload();
    } else {
      this.$getRequest.set(request);
    }
  }

  private cancelarPost() {
    this.postSub?.unsubscribe();
    this.postSub = null;
    this.$posting.set(false);
  }

  private manejarError(error: HttpErrorResponse, modo: ModoGet | null) {
    const mensajeBackend: string | undefined = error.error?.message;
    if (error.status === 404) {
      this._reservaData.set([]);
      this.notificationService.notify(
        modo?.tipo === 'id'
          ? `No existe la reserva N.º ${modo.idReserva}`
          : (mensajeBackend ?? 'No se encontró el recurso buscado'),
      );
    } else if (error.status === 0 || error.status >= 500) {
      // status 0: error de red o API apagada
      this.notificationService.notify('No se pudo buscar. Inténtalo de nuevo más tarde');
    } else {
      this.notificationService.notify(mensajeBackend ?? 'Los datos de búsqueda no son válidos');
    }
  }
}

const mismoRequest = (a: HttpResourceRequest, b: HttpResourceRequest) =>
  a.url === b.url && String(a.params ?? '') === String(b.params ?? '');
