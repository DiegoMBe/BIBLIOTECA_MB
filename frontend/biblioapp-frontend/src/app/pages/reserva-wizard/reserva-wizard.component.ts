import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import {
  MatList,
  MatListItem,
  MatListItemAvatar,
  MatListItemIcon,
  MatListItemLine,
  MatListItemTitle,
  MatListOption,
  MatSelectionList,
  MatSelectionListChange,
} from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatStepper, MatStepperModule, StepperOrientation } from '@angular/material/stepper';
import { finalize, map } from 'rxjs';
import { Cliente } from '../../model/cliente';
import { Libro } from '../../model/libro';
import { Reserva } from '../../model/reserva';
import { NotificationService } from '../../services/notification.service';
import { ReservaService } from '../../services/reserva.service';
import { ClienteStore } from '../../store/clientes.store';
import { LibroStore } from '../../store/libros.store';
import { MAX_LIBROS_RESERVA, ReservaWizardForm } from '../forms/reserva-wizard.form';

// Hasta este número de ejemplares se avisa que quedan pocos
const POCOS_EJEMPLARES = 3;

// Para buscar sin distinguir mayúsculas ni tildes
const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

@Component({
  imports: [
    MatStepperModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
    // Piezas sueltas en vez de MatListModule: este reexporta MatDividerModule y el compilador
    // pasaría a importar el mat-divider del layout desde la lista, que entonces iría entera
    // al paquete inicial
    MatSelectionList,
    MatListOption,
    MatList,
    MatListItem,
    MatListItemTitle,
    MatListItemLine,
    MatListItemAvatar,
    MatListItemIcon,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatSnackBarModule,
  ],
  providers: [ClienteStore, LibroStore, ReservaWizardForm],
  selector: 'app-reserva-wizard',
  styleUrl: './reserva-wizard.component.css',
  templateUrl: './reserva-wizard.component.html',
})
export class ReservaWizardComponent {
  protected readonly clienteStore = inject(ClienteStore);
  protected readonly libroStore = inject(LibroStore);
  protected readonly reservaWizardForm = inject(ReservaWizardForm);
  private readonly reservaService = inject(ReservaService);
  private readonly notificationService = inject(NotificationService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly breakpointObserver = inject(BreakpointObserver);

  protected readonly maxLibros = MAX_LIBROS_RESERVA;
  protected readonly $stepper = viewChild.required(MatStepper);

  // Vertical en pantallas de menos de 600 px
  protected readonly $orientation = toSignal(
    this.breakpointObserver
      .observe(Breakpoints.XSmall)
      .pipe(map((state): StepperOrientation => (state.matches ? 'vertical' : 'horizontal'))),
    { initialValue: 'horizontal' as StepperOrientation },
  );

  // Con error, value() de httpResource lanza una excepción: se usa una lista vacía
  private readonly $clientes = computed(() =>
    this.clienteStore.clientesResource.hasValue() ? this.clienteStore.$clientes() : [],
  );
  private readonly $libros = computed(() =>
    this.libroStore.librosResource.hasValue() ? this.libroStore.$libros() : [],
  );

  // ---- Paso 1: cliente ----
  // El texto del campo y el cliente elegido (idCliente en el formulario) son cosas distintas
  protected readonly $textoCliente = signal('');

  protected readonly $clientesFiltrados = computed(() => {
    const texto = normalizar(this.$textoCliente());
    return this.$clientes().filter((c) => normalizar(this.mostrarCliente(c)).includes(texto));
  });

  protected readonly $clienteElegido = computed(() => {
    const id = this.reservaWizardForm.$model().idCliente;
    return this.$clientes().find((c) => c.idCliente === id);
  });

  protected readonly $clienteValido = computed(
    () => !this.reservaWizardForm.isInvalid() && this.$clienteElegido() !== undefined,
  );

  // ---- Paso 2: libros ----
  protected readonly $idsLibros = signal<number[]>([]);
  protected readonly $filtroLibros = signal('');

  protected readonly $idsElegidos = computed(() => new Set(this.$idsLibros()));

  protected readonly $librosFiltrados = computed(() => {
    const texto = normalizar(this.$filtroLibros());
    return this.$libros().filter((libro) =>
      [libro.tituloLibro, libro.nombreCompletoAutor, libro.isbnLibro].some((valor) =>
        normalizar(valor ?? '').includes(texto),
      ),
    );
  });

  // Los libros completos, en el orden en que se eligieron
  protected readonly $librosElegidos = computed(() => {
    const porId = new Map(this.$libros().map((libro) => [libro.idLibro, libro]));
    return this.$idsLibros()
      .map((id) => porId.get(id))
      .filter((libro): libro is Libro => libro !== undefined);
  });

  protected readonly $limiteAlcanzado = computed(() => this.$idsLibros().length >= this.maxLibros);

  protected readonly $librosValidos = computed(() => {
    const total = this.$idsLibros().length;
    return total >= 1 && total <= this.maxLibros && this.$librosElegidos().length === total;
  });

  protected readonly $hayLibrosDisponibles = computed(() =>
    this.$libros().some((libro) => libro.disponible > 0),
  );

  // ---- Paso 3: guardar ----
  protected readonly $guardando = signal(false);

  protected readonly $puedeGuardar = computed(
    () => this.$clienteValido() && this.$librosValidos() && !this.$guardando(),
  );

  // Tras un 409 o 404: al terminar de recargar, volver al primer paso que quedó incompleto
  private readonly $revisarPasos = signal(false);

  constructor() {
    this.setupNotificationEffect();
    this.setupCorreccionEffect();
  }

  // El wizard no tiene listado detrás: él mismo muestra los avisos
  private setupNotificationEffect() {
    effect(() => {
      const message = this.notificationService.$message();
      if (message) {
        this.snackBar.open(message, 'INFO', {
          duration: 3000,
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
        this.notificationService.clear();
      }
    });
  }

  // Al recargar: quita los libros que ya no existen o sin ejemplares y el cliente que ya no existe
  private setupCorreccionEffect() {
    effect(() => {
      if (this.clienteStore.$loading() || this.libroStore.$loading()) return;
      const clientesResource = this.clienteStore.clientesResource;
      const librosResource = this.libroStore.librosResource;
      // Si una lectura falló, no se toca lo elegido en ese paso
      const clientes = clientesResource.hasValue() ? clientesResource.value() : null;
      const libros = librosResource.hasValue() ? librosResource.value() : null;
      const revisarPasos = this.$revisarPasos();

      untracked(() => {
        this.corregirSeleccion(clientes, libros);
        if (revisarPasos) {
          this.$revisarPasos.set(false);
          this.volverAlPasoIncompleto();
        }
      });
    });
  }

  private corregirSeleccion(clientes: Cliente[] | null, libros: Libro[] | null) {
    if (libros) {
      const conEjemplares = new Set(libros.filter((l) => l.disponible > 0).map((l) => l.idLibro));
      const ids = this.$idsLibros();
      const corregidos = ids.filter((id) => conEjemplares.has(id));
      if (corregidos.length !== ids.length) this.$idsLibros.set(corregidos);
    }

    const idCliente = this.reservaWizardForm.value().idCliente;
    if (clientes && idCliente !== null && !clientes.some((c) => c.idCliente === idCliente)) {
      this.reservaWizardForm.setCliente(null);
      this.$textoCliente.set('');
    }
  }

  // El primer paso incompleto manda; si los dos siguen completos se queda en el paso 3
  private volverAlPasoIncompleto() {
    const stepper = this.$stepper();
    if (this.reservaWizardForm.value().idCliente === null) {
      stepper.selectedIndex = 0;
    } else if (this.$idsLibros().length === 0) {
      stepper.selectedIndex = 1;
    }
  }

  // Mismo formato en las opciones, en displayWith y en el resumen
  protected readonly mostrarCliente = (cliente: Cliente | null | undefined) =>
    cliente ? `${cliente.nombres} ${cliente.apellidos} — ${cliente.cedula}` : '';

  onTextoCliente(event: Event) {
    this.$textoCliente.set((event.target as HTMLInputElement).value);
    // Editar el texto después de elegir anula el cliente
    if (this.reservaWizardForm.value().idCliente !== null) {
      this.reservaWizardForm.setCliente(null);
    }
  }

  onClienteSelected(event: MatAutocompleteSelectedEvent) {
    const cliente = event.option.value as Cliente;
    this.reservaWizardForm.setCliente(cliente.idCliente);
    this.$textoCliente.set(this.mostrarCliente(cliente));
  }

  onFiltroLibros(event: Event) {
    this.$filtroLibros.set((event.target as HTMLInputElement).value);
  }

  onLibrosChange(event: MatSelectionListChange) {
    for (const option of event.options) {
      this.setLibroElegido(option.value as number, option.selected);
    }
  }

  setLibroElegido(idLibro: number, elegido: boolean) {
    this.$idsLibros.update((ids) => {
      if (!elegido) return ids.filter((id) => id !== idLibro);
      if (ids.includes(idLibro) || ids.length >= this.maxLibros) return ids;
      return [...ids, idLibro];
    });
  }

  // Sin ejemplares, o ya hay 10 elegidos y este no es uno de ellos
  // Nivel de disponibilidad para el estilo: agotado (0), pocos (1 a POCOS_EJEMPLARES) o alto
  protected nivelDisponibilidad(libro: Libro): 'agotado' | 'pocos' | 'alto' {
    if (libro.disponible <= 0) return 'agotado';
    return libro.disponible <= POCOS_EJEMPLARES ? 'pocos' : 'alto';
  }

  protected iconoDisponibilidad(libro: Libro) {
    const iconos = { agotado: 'block', pocos: 'warning', alto: 'check_circle' };
    return iconos[this.nivelDisponibilidad(libro)];
  }

  protected libroDeshabilitado(libro: Libro) {
    if (this.$idsElegidos().has(libro.idLibro)) return false;
    return libro.disponible <= 0 || this.$limiteAlcanzado();
  }

  guardar() {
    // $guardando evita reservas duplicadas al pulsar Guardar varias veces
    if (!this.$puedeGuardar()) return;

    const reserva: Reserva = {
      idCliente: this.reservaWizardForm.value().idCliente,
      detalle: this.$idsLibros().map((idLibro) => ({ idLibro })),
    };

    this.$guardando.set(true);
    this.reservaService
      .save(reserva)
      .pipe(finalize(() => this.$guardando.set(false)))
      .subscribe({
        next: () => {
          this.notificationService.notify('RESERVA REGISTRADA!!');
          this.libroStore.reload(); // Los ejemplares bajaron
          this.limpiar();
        },
        // Con error se queda en el paso 3 con los datos, para corregir o reintentar
        error: (error: HttpErrorResponse) => this.manejarError(error),
      });
  }

  private manejarError(error: HttpErrorResponse) {
    const mensajeBackend: string | undefined = error.error?.message;
    if (error.status === 409) {
      // Algún libro se quedó sin ejemplares
      this.notificationService.notify(mensajeBackend ?? 'LIBRO NO DISPONIBLE');
      this.libroStore.reload();
      this.$revisarPasos.set(true);
    } else if (error.status === 404) {
      // El cliente o algún libro ya no existe
      this.notificationService.notify(mensajeBackend ?? 'El cliente o un libro ya no existe');
      this.clienteStore.reload();
      this.libroStore.reload();
      this.$revisarPasos.set(true);
    } else if (error.status === 0 || error.status >= 500) {
      // status 0: error de red o API apagada
      this.notificationService.notify('No se pudo guardar. Inténtalo de nuevo más tarde');
    } else {
      this.notificationService.notify('No se puede guardar: los datos no son válidos');
    }
  }

  private limpiar() {
    this.reservaWizardForm.reset();
    this.$textoCliente.set('');
    this.$idsLibros.set([]);
    this.$filtroLibros.set('');
    this.$stepper().reset();
  }
}
