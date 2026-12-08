import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
// Piezas sueltas en vez de MatListModule (este reexporta MatDividerModule, ver reserva-wizard)
import { MatList, MatListItem, MatListItemLine, MatListItemTitle } from '@angular/material/list';
import { ConsultaReserva } from '../../../model/consulta-reserva';

// Detalle de solo lectura: los libros ya vienen en la respuesta, no hace peticiones
@Component({
  imports: [
    DatePipe,
    MatButtonModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose,
    MatList,
    MatListItem,
    MatListItemTitle,
    MatListItemLine,
  ],
  selector: 'app-search-dialog',
  template: `
    <h2 mat-dialog-title>Reserva N.º {{ reserva.idReserva }}</h2>
    <mat-dialog-content>
      <p class="dato">
        <strong>Fecha:</strong> {{ reserva.fechaReserva | date: 'dd/MM/yyyy HH:mm' }}
      </p>
      <p class="dato"><strong>Cliente:</strong> {{ reserva.cliente }}</p>
      <h3 class="subtitulo">Libros ({{ reserva.libros.length }})</h3>
      <mat-list aria-label="Libros de la reserva">
        @for (libro of reserva.libros; track libro.idLibro) {
          <mat-list-item>
            <span matListItemTitle>{{ libro.titulo }}</span>
            <span matListItemLine>{{ libro.autor }} · ISBN {{ libro.isbn }}</span>
          </mat-list-item>
        }
      </mat-list>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-flat-button type="button" mat-dialog-close>Cerrar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .dato {
      margin: 4px 0;
    }
    .subtitulo {
      margin: 16px 0 0;
      font-size: 1rem;
    }
  `,
})
export class SearchDialogComponent {
  protected readonly reserva = inject<ConsultaReserva>(MAT_DIALOG_DATA);
}
