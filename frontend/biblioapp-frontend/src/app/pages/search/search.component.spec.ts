import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { By } from '@angular/platform-browser';
import { environment } from '../../../environments/environment.development';
import { Cliente } from '../../model/cliente';
import { ConsultaReserva } from '../../model/consulta-reserva';
import { NotificationService } from '../../services/notification.service';
import {
  PESTANA_CLIENTE,
  PESTANA_FECHAS,
  PESTANA_LIBRO,
  PESTANA_NUMERO,
  PESTANA_TODAS,
  SearchComponent,
} from './search.component';

const CLIENTES_URL = `${environment.HOST}/v1/clientes`;
const RESERVAS_URL = `${environment.HOST}/v1/reservas`;

const CLIENTES: Cliente[] = [
  { idCliente: 1, nombres: 'Ana', apellidos: 'Pérez', cedula: '0102030405', email: 'ana@x.com' },
];

const reserva = (idReserva: number, libros = 1): ConsultaReserva => ({
  idReserva,
  fechaReserva: `2026-12-0${(idReserva % 9) + 1}T10:15:30`,
  idCliente: 1,
  cliente: 'Ana Pérez',
  libros: Array.from({ length: libros }, (_, i) => ({
    idLibro: i + 1,
    titulo: `Libro ${i + 1}`,
    autor: `Autor ${i + 1}`,
    isbn: `978-0-00-00000${i + 1}-0`,
  })),
});

describe('SearchComponent', () => {
  let fixture: ComponentFixture<SearchComponent>;
  // Acceso a los miembros protegidos del componente desde la prueba
  let search: any;
  let httpMock: HttpTestingController;
  let notify: ReturnType<typeof vi.spyOn>;

  const reservasPendientes = () => httpMock.match((r) => r.url.startsWith(RESERVAS_URL));

  const setModel = (cambios: Record<string, unknown>) =>
    search.searchForm.$model.update((m: object) => ({ ...m, ...cambios }));

  const enPestana = async (pestana: number) => {
    search.$pestana.set(pestana);
    await fixture.whenStable();
  };

  // Las búsquedas GET van por httpResource: hace falta un tick para que salga la petición.
  // No se espera whenStable() aquí: con una petición sin responder la app no se estabiliza
  const buscar = async () => {
    search.buscar();
    TestBed.tick();
  };

  const filas = () => search.searchStore.$reservaData() as ConsultaReserva[];

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [SearchComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    notify = vi.spyOn(TestBed.inject(NotificationService), 'notify');
    fixture = TestBed.createComponent(SearchComponent);
    search = fixture.componentInstance;
    TestBed.tick();
    httpMock.expectOne(CLIENTES_URL).flush(CLIENTES);
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('no pide reservas al abrir la pantalla', async () => {
    await fixture.whenStable();
    expect(reservasPendientes().length).toBe(0);
    expect(search.searchStore.$buscado()).toBe(false);
  });

  it('busca por N.º y muestra el objeto como una fila', async () => {
    setModel({ idReserva: 7 });
    await buscar();
    httpMock.expectOne(`${RESERVAS_URL}/7`).flush(reserva(7, 3));
    await fixture.whenStable();
    expect(filas().map((r) => r.idReserva)).toEqual([7]);
  });

  it('busca por cliente elegido de la lista', async () => {
    await enPestana(PESTANA_CLIENTE);
    expect(search.$puedeBuscar()).toBe(false);
    search.onClienteSelected({ option: { value: CLIENTES[0] } } as MatAutocompleteSelectedEvent);
    await buscar();
    httpMock.expectOne(`${RESERVAS_URL}/cliente/1`).flush([reserva(1), reserva(2)]);
    await fixture.whenStable();
    expect(filas().length).toBe(2);
  });

  it('busca por fechas con formato yyyy-MM-dd', async () => {
    await enPestana(PESTANA_FECHAS);
    setModel({ fechaInicio: new Date(2026, 11, 1), fechaFin: new Date(2026, 11, 8) });
    await buscar();
    const req = httpMock.expectOne((r) => r.url === `${RESERVAS_URL}/search/dates`);
    expect(req.request.params.get('date1')).toBe('2026-12-01');
    expect(req.request.params.get('date2')).toBe('2026-12-08');
    req.flush([reserva(3)]);
    await fixture.whenStable();
    expect(filas().length).toBe(1);
  });

  it('busca solo con fecha desde (no envía date2)', async () => {
    await enPestana(PESTANA_FECHAS);
    setModel({ fechaInicio: new Date(2026, 11, 7) });
    expect(search.$puedeBuscar()).toBe(true);
    await buscar();
    const req = httpMock.expectOne((r) => r.url === `${RESERVAS_URL}/search/dates`);
    expect(req.request.params.get('date1')).toBe('2026-12-07');
    expect(req.request.params.has('date2')).toBe(false);
    req.flush([reserva(9)]);
  });

  it('busca solo con fecha hasta (no envía date1)', async () => {
    await enPestana(PESTANA_FECHAS);
    setModel({ fechaFin: new Date(2026, 11, 1) });
    await buscar();
    const req = httpMock.expectOne((r) => r.url === `${RESERVAS_URL}/search/dates`);
    expect(req.request.params.has('date1')).toBe(false);
    expect(req.request.params.get('date2')).toBe('2026-12-01');
    req.flush([reserva(1)]);
  });

  it('no deja buscar con una fecha escrita que no se entiende ni con desde posterior a hasta', async () => {
    await enPestana(PESTANA_FECHAS);
    setModel({ fechaFin: new Date(2026, 11, 8) });
    // Texto en desde que el datepicker no pudo convertir (el modelo queda en null)
    search.onTextoFecha('desde', { target: { value: '31/02/2026' } } as unknown as Event);
    expect(search.$puedeBuscar()).toBe(false);

    search.onTextoFecha('desde', { target: { value: '' } } as unknown as Event);
    expect(search.$puedeBuscar()).toBe(true);

    setModel({ fechaInicio: new Date(2026, 11, 9) });
    expect(search.$puedeBuscar()).toBe(false);
    expect(search.searchForm.rangoFechasValido()).toBe(false);
  });

  it('busca por libro con POST y envía los campos en blanco como null', async () => {
    await enPestana(PESTANA_LIBRO);
    setModel({ isbn: '  ', titulo: ' soledad ', autor: '' });
    await buscar();
    const req = httpMock.expectOne(`${RESERVAS_URL}/search/libro`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ isbn: null, titulo: 'soledad', autor: null });
    req.flush([reserva(4, 2)]);
    await fixture.whenStable();
    expect(filas()[0].libros.length).toBe(2);
  });

  it('la pestaña Todas lista todas las reservas con GET /v1/reservas', async () => {
    await enPestana(PESTANA_TODAS);
    // No tiene campos: Buscar está habilitado de entrada
    expect(search.$puedeBuscar()).toBe(true);
    await buscar();
    const req = httpMock.expectOne((r) => r.url === RESERVAS_URL);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys().length).toBe(0);
    req.flush([reserva(3, 2), reserva(2), reserva(1, 3)]);
    await fixture.whenStable();
    expect(filas().map((r) => r.idReserva)).toEqual([3, 2, 1]);
  });

  it('la pestaña Todas sin reservas muestra "No se encontraron reservas"', async () => {
    await enPestana(PESTANA_TODAS);
    await buscar();
    httpMock.expectOne(RESERVAS_URL).flush([]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(filas().length).toBe(0);
    const estado = fixture.debugElement.query(By.css('.estado')).nativeElement as HTMLElement;
    expect(estado.textContent).toContain('No se encontraron reservas');
  });

  it('una búsqueda en otra pestaña reemplaza los resultados', async () => {
    setModel({ idReserva: 7 });
    await buscar();
    httpMock.expectOne(`${RESERVAS_URL}/7`).flush(reserva(7));
    await fixture.whenStable();

    await enPestana(PESTANA_LIBRO);
    setModel({ titulo: 'x' });
    await buscar();
    httpMock.expectOne(`${RESERVAS_URL}/search/libro`).flush([reserva(1), reserva(2)]);
    await fixture.whenStable();
    expect(filas().map((r) => r.idReserva)).toEqual([1, 2]);
  });

  it('repetir la misma búsqueda GET vuelve a pedirla', async () => {
    setModel({ idReserva: 7 });
    await buscar();
    httpMock.expectOne(`${RESERVAS_URL}/7`).flush(reserva(7));
    await fixture.whenStable();
    await buscar();
    httpMock.expectOne(`${RESERVAS_URL}/7`).flush(reserva(7));
    await fixture.whenStable();
    expect(filas().length).toBe(1);
  });

  it('Buscar está deshabilitado con la pestaña activa incompleta', async () => {
    expect(search.$puedeBuscar()).toBe(false); // N.º vacío
    setModel({ idReserva: 0 });
    expect(search.$puedeBuscar()).toBe(false);
    await enPestana(PESTANA_FECHAS);
    expect(search.$puedeBuscar()).toBe(false); // sin ninguna fecha
    await enPestana(PESTANA_LIBRO);
    setModel({ isbn: '   ' });
    expect(search.$puedeBuscar()).toBe(false);

    const boton = fixture.debugElement.query(By.css('button[type="submit"]'));
    fixture.detectChanges();
    expect(boton.nativeElement.disabled).toBe(true);

    search.buscar();
    TestBed.tick();
    expect(reservasPendientes().length).toBe(0);
  });

  it('Enter (submit del formulario) lanza la búsqueda de la pestaña activa', async () => {
    setModel({ idReserva: 5 });
    await fixture.whenStable();
    const form = fixture.debugElement.query(By.css('form'));
    const evento = new Event('submit', { cancelable: true });
    form.triggerEventHandler('submit', evento);
    TestBed.tick();
    expect(evento.defaultPrevented).toBe(true);
    httpMock.expectOne(`${RESERVAS_URL}/5`).flush(reserva(5));
  });

  it('un 404 del N.º avisa y deja la tabla vacía', async () => {
    setModel({ idReserva: 1 });
    await buscar();
    httpMock.expectOne(`${RESERVAS_URL}/1`).flush(reserva(1));
    await fixture.whenStable();

    setModel({ idReserva: 99 });
    await buscar();
    httpMock
      .expectOne(`${RESERVAS_URL}/99`)
      .flush({ message: 'ID NOT FOUND: 99' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();
    expect(notify).toHaveBeenCalledWith('No existe la reserva N.º 99');
    expect(filas()).toEqual([]);
  });

  it('un 400 muestra el message del backend', async () => {
    await enPestana(PESTANA_FECHAS);
    setModel({ fechaInicio: new Date(2026, 11, 1), fechaFin: new Date(2026, 11, 8) });
    await buscar();
    httpMock
      .expectOne((r) => r.url === `${RESERVAS_URL}/search/dates`)
      .flush(
        { message: 'INVALID VALUE FOR date1: 2026-13-01' },
        { status: 400, statusText: 'Bad Request' },
      );
    await fixture.whenStable();
    expect(notify).toHaveBeenCalledWith('INVALID VALUE FOR date1: 2026-13-01');
  });

  it('Limpiar vacía el formulario y la tabla, y cancela un POST en curso', async () => {
    await enPestana(PESTANA_LIBRO);
    setModel({ autor: 'garcía' });
    await buscar();
    const req = httpMock.expectOne(`${RESERVAS_URL}/search/libro`);

    search.limpiar();
    await fixture.whenStable();
    expect(req.cancelled).toBe(true);
    expect(search.searchForm.value().autor).toBe('');
    expect(filas()).toEqual([]);
    expect(search.searchStore.$buscado()).toBe(false);
    expect(search.searchStore.$loading()).toBe(false);
  });

  it('una búsqueda nueva vuelve a la primera página y la columna libros ordena por cantidad', async () => {
    await enPestana(PESTANA_LIBRO);
    setModel({ titulo: 'x' });
    await buscar();
    const muchas = Array.from({ length: 12 }, (_, i) => reserva(i + 1, (i % 3) + 1));
    httpMock.expectOne(`${RESERVAS_URL}/search/libro`).flush(muchas);
    await fixture.whenStable();

    const paginator = search.$paginator();
    paginator.nextPage();
    expect(paginator.pageIndex).toBe(1);

    await buscar();
    httpMock.expectOne(`${RESERVAS_URL}/search/libro`).flush(muchas.slice(0, 7));
    await fixture.whenStable();
    expect(paginator.pageIndex).toBe(0);

    expect(search.dataSource.sortingDataAccessor(reserva(1, 3), 'libros')).toBe(3);
  });

  it('con el backend apagado avisa del error', async () => {
    await enPestana(PESTANA_NUMERO);
    setModel({ idReserva: 3 });
    await buscar();
    httpMock.expectOne(`${RESERVAS_URL}/3`).error(new ProgressEvent('error'), { status: 0 });
    await fixture.whenStable();
    expect(notify).toHaveBeenCalledWith('No se pudo buscar. Inténtalo de nuevo más tarde');
  });
});
