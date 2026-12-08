import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatListOption } from '@angular/material/list';
import { By } from '@angular/platform-browser';
import { environment } from '../../../environments/environment.development';
import { Cliente } from '../../model/cliente';
import { Libro } from '../../model/libro';
import { NotificationService } from '../../services/notification.service';
import { ReservaWizardComponent } from './reserva-wizard.component';

const CLIENTES_URL = `${environment.HOST}/v1/clientes`;
const LIBROS_URL = `${environment.HOST}/v1/libros`;
const RESERVAS_URL = `${environment.HOST}/v1/reservas`;

const CLIENTES: Cliente[] = [
  { idCliente: 1, nombres: 'Ana', apellidos: 'Pérez', cedula: '0102030405', email: 'ana@x.com' },
  { idCliente: 2, nombres: 'Luis', apellidos: 'Gómez', cedula: '0911111111', email: 'luis@x.com' },
];

const libro = (idLibro: number, disponible = 3): Libro => ({
  idLibro,
  idCategoria: 1,
  tituloLibro: `Libro ${idLibro}`,
  nombreCompletoAutor: `Autor ${idLibro}`,
  isbnLibro: `978-0-00-00000${idLibro}-0`,
  foto: '',
  disponible,
});

// 12 libros con ejemplares y uno sin ejemplares (id 99)
const LIBROS: Libro[] = [...Array.from({ length: 12 }, (_, i) => libro(i + 1)), libro(99, 0)];

describe('ReservaWizardComponent', () => {
  let fixture: ComponentFixture<ReservaWizardComponent>;
  // Acceso a los miembros protegidos del componente desde la prueba
  let wizard: any;
  let httpMock: HttpTestingController;
  let notify: ReturnType<typeof vi.spyOn>;

  const elegirCliente = (cliente: Cliente) =>
    wizard.onClienteSelected({ option: { value: cliente } } as MatAutocompleteSelectedEvent);

  const stepper = () => wizard.$stepper();

  // Cliente 1 y los libros indicados, y avanza hasta el paso 3
  const llegarAlPaso3 = async (ids: number[]) => {
    elegirCliente(CLIENTES[0]);
    ids.forEach((id) => wizard.setLibroElegido(id, true));
    await fixture.whenStable();
    stepper().next();
    await fixture.whenStable();
    stepper().next();
    await fixture.whenStable();
    expect(stepper().selectedIndex).toBe(2);
  };

  // Las lecturas se hacen con httpResource: se responden aquí
  const responderLecturas = async (clientes: Cliente[] | null, libros: Libro[] | null) => {
    TestBed.tick();
    if (clientes) httpMock.expectOne(CLIENTES_URL).flush(clientes);
    if (libros) httpMock.expectOne(LIBROS_URL).flush(libros);
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [ReservaWizardComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    notify = vi.spyOn(TestBed.inject(NotificationService), 'notify');
    fixture = TestBed.createComponent(ReservaWizardComponent);
    wizard = fixture.componentInstance;
    await responderLecturas(CLIENTES, LIBROS);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('filtra clientes por nombre y cédula, y escribir después de elegir anula el cliente', async () => {
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[matInput]');
    const escribir = async (texto: string) => {
      input.value = texto;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };

    await escribir('perez'); // sin tilde ni mayúscula
    expect(wizard.$clientesFiltrados().map((c: Cliente) => c.idCliente)).toEqual([1]);

    await escribir('0911');
    expect(wizard.$clientesFiltrados().map((c: Cliente) => c.idCliente)).toEqual([2]);

    elegirCliente(CLIENTES[1]);
    await fixture.whenStable();
    expect(wizard.reservaWizardForm.value().idCliente).toBe(2);
    expect(wizard.$clienteValido()).toBe(true);

    await escribir('Luis Gómez — 0911111111x');
    expect(wizard.reservaWizardForm.value().idCliente).toBeNull();
    expect(wizard.$clienteValido()).toBe(false);
  });

  it('no avanza del paso 1 sin cliente ni del paso 2 sin libros', async () => {
    stepper().next();
    await fixture.whenStable();
    expect(stepper().selectedIndex).toBe(0);

    elegirCliente(CLIENTES[0]);
    await fixture.whenStable();
    stepper().next();
    await fixture.whenStable();
    expect(stepper().selectedIndex).toBe(1);

    stepper().next();
    await fixture.whenStable();
    expect(stepper().selectedIndex).toBe(1);
  });

  it('deshabilita los libros sin ejemplares y, con 10 elegidos, el resto', async () => {
    elegirCliente(CLIENTES[0]);
    await fixture.whenStable();
    stepper().next();
    await fixture.whenStable();

    const opciones = () =>
      fixture.debugElement
        .queryAll(By.directive(MatListOption))
        .map((de) => de.injector.get(MatListOption));
    const opcion = (id: number) => opciones().find((o) => o.value === id);

    expect(opcion(99).disabled).toBe(true);
    expect(opcion(1).disabled).toBe(false);

    for (let id = 1; id <= 10; id++) wizard.setLibroElegido(id, true);
    await fixture.whenStable();

    expect(wizard.$idsLibros().length).toBe(10);
    expect(opcion(11).disabled).toBe(true);
    expect(opcion(12).disabled).toBe(true);
    expect(opcion(1).disabled).toBe(false); // los elegidos se pueden quitar
    expect(fixture.nativeElement.textContent).toContain('10 / 10');

    wizard.setLibroElegido(11, true); // no pasa del máximo
    expect(wizard.$idsLibros().length).toBe(10);
  });

  it('Guardar envía { idCliente, detalle } una sola vez y, con 201, deja el wizard vacío', async () => {
    await llegarAlPaso3([2, 5]);

    wizard.guardar();
    wizard.guardar(); // segundo clic mientras se guarda
    const req = httpMock.expectOne(RESERVAS_URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ idCliente: 1, detalle: [{ idLibro: 2 }, { idLibro: 5 }] });

    req.flush(null, { status: 201, statusText: 'Created' });
    await responderLecturas(null, LIBROS); // recarga de libros

    expect(notify).toHaveBeenCalledWith('RESERVA REGISTRADA!!');
    expect(stepper().selectedIndex).toBe(0);
    expect(wizard.reservaWizardForm.value().idCliente).toBeNull();
    expect(wizard.$textoCliente()).toBe('');
    expect(wizard.$idsLibros()).toEqual([]);
    expect(wizard.$guardando()).toBe(false);
  });

  it('con 409 avisa con el message del backend, sigue en el paso 3 y quita el libro', async () => {
    await llegarAlPaso3([2, 5]);

    wizard.guardar();
    httpMock
      .expectOne(RESERVAS_URL)
      .flush(
        { message: 'LIBRO NO DISPONIBLE: 5 - Libro 5' },
        { status: 409, statusText: 'Conflict' },
      );
    await responderLecturas(
      null,
      LIBROS.map((l) => (l.idLibro === 5 ? { ...l, disponible: 0 } : l)),
    );

    expect(notify).toHaveBeenCalledWith('LIBRO NO DISPONIBLE: 5 - Libro 5');
    expect(stepper().selectedIndex).toBe(2);
    expect(wizard.$idsLibros()).toEqual([2]);
    expect(wizard.reservaWizardForm.value().idCliente).toBe(1);
  });

  it('con 409 sobre el único libro elegido vuelve al paso 2', async () => {
    await llegarAlPaso3([5]);

    wizard.guardar();
    httpMock
      .expectOne(RESERVAS_URL)
      .flush(
        { message: 'LIBRO NO DISPONIBLE: 5 - Libro 5' },
        { status: 409, statusText: 'Conflict' },
      );
    await responderLecturas(
      null,
      LIBROS.map((l) => (l.idLibro === 5 ? { ...l, disponible: 0 } : l)),
    );

    expect(wizard.$idsLibros()).toEqual([]);
    expect(stepper().selectedIndex).toBe(1);
  });

  it('con 404 de un cliente que ya no existe vuelve al paso 1', async () => {
    await llegarAlPaso3([2]);

    wizard.guardar();
    httpMock
      .expectOne(RESERVAS_URL)
      .flush({ message: 'ID NOT FOUND: 1' }, { status: 404, statusText: 'Not Found' });
    await responderLecturas([CLIENTES[1]], LIBROS);

    expect(notify).toHaveBeenCalledWith('ID NOT FOUND: 1');
    expect(wizard.reservaWizardForm.value().idCliente).toBeNull();
    expect(wizard.$textoCliente()).toBe('');
    expect(wizard.$idsLibros()).toEqual([2]);
    expect(stepper().selectedIndex).toBe(0);
  });

  it('con el backend apagado avisa y conserva los datos en el paso 3', async () => {
    await llegarAlPaso3([2]);

    wizard.guardar();
    httpMock.expectOne(RESERVAS_URL).error(new ProgressEvent('error'), { status: 0 });
    await fixture.whenStable();

    expect(notify).toHaveBeenCalledWith('No se pudo guardar. Inténtalo de nuevo más tarde');
    expect(stepper().selectedIndex).toBe(2);
    expect(wizard.$idsLibros()).toEqual([2]);
    expect(wizard.$guardando()).toBe(false);
  });
});
