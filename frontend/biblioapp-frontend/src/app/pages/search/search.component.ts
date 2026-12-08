import { formatDate } from '@angular/common';
import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  LOCALE_ID,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { Cliente } from '../../model/cliente';
import { ConsultaReserva } from '../../model/consulta-reserva';
import { FilterReserva } from '../../model/filter-reserva';
import { NotificationService } from '../../services/notification.service';
import { provideDatepickerEs } from '../../shared/datepicker/datepicker-es';
import { ClienteStore } from '../../store/clientes.store';
import { SearchStore } from '../../store/search.store';
import { SearchForm } from '../forms/search.form';
import { SearchDialogComponent } from './search-dialog/search-dialog.component';

// Pestañas de búsqueda, en el orden del mat-tab-group
export const PESTANA_NUMERO = 0;
export const PESTANA_CLIENTE = 1;
export const PESTANA_FECHAS = 2;
export const PESTANA_LIBRO = 3;
export const PESTANA_TODAS = 4;

// Para buscar clientes sin distinguir mayúsculas ni tildes
const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Texto recortado, o null si queda vacío (el backend ignora los null)
const textoONull = (valor: string) => (valor.trim() ? valor.trim() : null);

@Component({
  imports: [
    DatePipe,
    FormField,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
    MatDatepickerModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatSnackBarModule,
  ],
  // provideDatepickerEs(): calendario en español y fechas en formato dd/MM/yyyy
  providers: [SearchForm, SearchStore, ClienteStore, provideDatepickerEs()],
  selector: 'app-search',
  styleUrl: './search.component.css',
  templateUrl: './search.component.html',
})
export class SearchComponent {
  protected readonly searchForm = inject(SearchForm);
  protected readonly searchStore = inject(SearchStore);
  protected readonly clienteStore = inject(ClienteStore);
  private readonly notificationService = inject(NotificationService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly locale = inject(LOCALE_ID);

  // Pestaña activa: decide qué búsqueda hace Buscar
  protected readonly $pestana = signal(PESTANA_NUMERO);

  // ---- Fechas ----
  // Texto escrito en cada campo: si hay texto pero el datepicker no lo entendió (valor null),
  // la fecha es inválida y no se puede buscar (sin esto se buscaría como si el campo estuviera vacío)
  protected readonly $textoDesde = signal('');
  protected readonly $textoHasta = signal('');

  protected readonly $desdeInvalida = computed(
    () => this.$textoDesde().trim() !== '' && this.searchForm.$model().fechaInicio === null,
  );
  protected readonly $hastaInvalida = computed(
    () => this.$textoHasta().trim() !== '' && this.searchForm.$model().fechaFin === null,
  );

  protected readonly $puedeBuscar = computed(() => {
    const pestana = this.$pestana();
    if (pestana === PESTANA_FECHAS && (this.$desdeInvalida() || this.$hastaInvalida())) {
      return false;
    }
    return this.searchForm.pestanaValida(pestana) && !this.searchStore.$loading();
  });

  // ---- Cliente (mismo patrón que el paso 1 del wizard) ----
  protected readonly $textoCliente = signal('');

  // Con error, value() de httpResource lanza una excepción: se usa una lista vacía
  private readonly $clientes = computed(() =>
    this.clienteStore.clientesResource.hasValue() ? this.clienteStore.$clientes() : [],
  );

  protected readonly $clientesFiltrados = computed(() => {
    const texto = normalizar(this.$textoCliente());
    return this.$clientes().filter((c) => normalizar(this.mostrarCliente(c)).includes(texto));
  });

  // ---- Tabla ----
  protected readonly dataSource = new MatTableDataSource<ConsultaReserva>();
  protected readonly displayedColumns: string[] = [
    'idReserva',
    'fechaReserva',
    'cliente',
    'libros',
    'acciones',
  ];
  // La tabla está siempre en el DOM (no va dentro de un @if): así estos viewChild existen desde el inicio
  protected readonly $paginator = viewChild(MatPaginator);
  protected readonly $sort = viewChild(MatSort);

  constructor() {
    this.setupSort();
    this.setupTableEffect();
    this.setupNotificationEffect();
  }

  // libros es una lista: se ordena por cantidad. fechaReserva es ISO: su texto ordena igual que la fecha
  private setupSort() {
    this.dataSource.sortingDataAccessor = (row, column) => {
      switch (column) {
        case 'libros':
          return row.libros.length;
        case 'fechaReserva':
          return row.fechaReserva;
        case 'idReserva':
          return row.idReserva;
        case 'cliente':
          return row.cliente;
        default:
          return '';
      }
    };
  }

  private setupTableEffect() {
    effect(() => {
      const data = this.searchStore.$reservaData();
      const p = this.$paginator();
      const s = this.$sort();

      untracked(() => {
        this.dataSource.data = data;
        this.dataSource.paginator = p ?? null;
        this.dataSource.sort = s ?? null;
        // Cada búsqueda nueva empieza en la primera página
        p?.firstPage();
      });
    });
  }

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

  // Mismo formato en las opciones y en displayWith
  protected readonly mostrarCliente = (cliente: Cliente | null | undefined) =>
    cliente ? `${cliente.nombres} ${cliente.apellidos} — ${cliente.cedula}` : '';

  onTextoCliente(event: Event) {
    this.$textoCliente.set((event.target as HTMLInputElement).value);
    // Editar el texto después de elegir anula el cliente
    if (this.searchForm.value().idCliente !== null) {
      this.searchForm.setCliente(null);
    }
  }

  onClienteSelected(event: MatAutocompleteSelectedEvent) {
    const cliente = event.option.value as Cliente;
    this.searchForm.setCliente(cliente.idCliente);
    this.$textoCliente.set(this.mostrarCliente(cliente));
  }

  // Lo llaman el botón Buscar y Enter (submit del formulario)
  buscar(event?: Event) {
    event?.preventDefault();
    if (!this.$puedeBuscar()) return;

    const m = this.searchForm.value();
    switch (this.$pestana()) {
      case PESTANA_NUMERO:
        this.searchStore.searchById(m.idReserva);
        break;
      case PESTANA_CLIENTE:
        this.searchStore.searchByCliente(m.idCliente);
        break;
      case PESTANA_FECHAS:
        // La fecha que falta va como null y no se envía
        this.searchStore.searchByDates(this.formatear(m.fechaInicio), this.formatear(m.fechaFin));
        break;
      case PESTANA_LIBRO:
        this.searchStore.searchByLibro(
          new FilterReserva(textoONull(m.isbn), textoONull(m.titulo), textoONull(m.autor)),
        );
        break;
      case PESTANA_TODAS:
        this.searchStore.searchAll();
        break;
    }
  }

  onTextoFecha(campo: 'desde' | 'hasta', event: Event) {
    const texto = (event.target as HTMLInputElement).value;
    (campo === 'desde' ? this.$textoDesde : this.$textoHasta).set(texto);
  }

  limpiar() {
    this.searchForm.reset();
    this.$textoCliente.set('');
    this.$textoDesde.set('');
    this.$textoHasta.set('');
    this.searchStore.clear();
  }

  verDetalle(reserva: ConsultaReserva) {
    this.dialog.open(SearchDialogComponent, {
      data: reserva,
      width: '520px',
      maxWidth: '95vw',
    });
  }

  // Formato que espera el backend (yyyy-MM-dd); null si no hay fecha
  private formatear(fecha: Date | null) {
    return fecha ? formatDate(fecha, 'yyyy-MM-dd', this.locale) : null;
  }
}
