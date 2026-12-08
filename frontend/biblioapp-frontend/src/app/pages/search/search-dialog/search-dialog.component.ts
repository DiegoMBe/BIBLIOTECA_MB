import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
// Piezas sueltas en vez de MatListModule (este reexporta MatDividerModule, ver reserva-wizard)
import {
  MatList,
  MatListItem,
  MatListItemAvatar,
  MatListItemIcon,
  MatListItemLine,
  MatListItemTitle,
} from '@angular/material/list';
import { ConsultaReserva } from '../../../model/consulta-reserva';

// Detalle de solo lectura: los libros ya vienen en la respuesta, no hace peticiones
@Component({
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose,
    MatList,
    MatListItem,
    MatListItemTitle,
    MatListItemLine,
    MatListItemAvatar,
    MatListItemIcon,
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
          <mat-list-item class="libro">
            <!-- Portada a la izquierda; al pasar el mouse se amplía (solo visual, no cambia el diseño) -->
            @if (libro.foto) {
              <img
                matListItemAvatar
                class="portada"
                [src]="libro.foto"
                [alt]="'Portada de ' + libro.titulo"
                width="40"
                height="56"
                loading="lazy"
              />
            } @else {
              <mat-icon matListItemIcon class="sin-portada" aria-hidden="true">menu_book</mat-icon>
            }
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
    /* Espacio arriba y abajo para que la portada ampliada del primer y último libro no se corte */
    mat-list {
      padding-block: 24px;
    }
    /* Material recorta el contenido del item: sin esto la portada ampliada quedaría cortada */
    .libro {
      overflow: visible;
    }
    /* Rectangular como en el listado de libros (Material la haría redonda) */
    img.portada.portada {
      width: 40px;
      height: 56px;
      border-radius: 4px;
      object-fit: cover;
      overflow: hidden; /* Si la URL no carga, el texto alternativo no desborda */
      background: var(--mat-sys-surface-container-high, #eee);
      position: relative;
      transform-origin: left center;
      transition:
        transform 150ms ease-out,
        box-shadow 150ms ease-out;
    }
    img.portada.portada:hover {
      transform: scale(1.8);
      z-index: 2;
      box-shadow: 0 4px 12px rgb(0 0 0 / 30%);
    }
    @media (prefers-reduced-motion: reduce) {
      img.portada.portada {
        transition: none;
      }
    }
    .sin-portada {
      color: var(--mat-sys-on-surface-variant, #555);
    }
  `,
})
export class SearchDialogComponent {
  protected readonly reserva = inject<ConsultaReserva>(MAT_DIALOG_DATA);
}
