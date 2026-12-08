import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { filter, switchMap } from 'rxjs';
import { Libro } from '../../model/libro';
import { LibroService } from '../../services/libro.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { CategoriaStore } from '../../store/categorias.store';
import { LibroStore } from '../../store/libros.store';
import { LibroDialogData, LibroEditComponent } from './libro-edit/libro-edit.component';

// La API de libros solo entrega idCategoria: la fila agrega el nombre
type LibroRow = Libro & { nombreCategoria: string };

@Component({
  imports: [
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatPaginatorModule,
    MatSortModule,
    MatIconModule,
    MatSnackBarModule,
  ],
  providers: [LibroStore, CategoriaStore],
  selector: 'app-libro',
  styleUrl: './libro.component.css',
  templateUrl: './libro.component.html',
})
export class LibroComponent {
  private readonly libroService = inject(LibroService);
  private readonly libroStore = inject(LibroStore);
  private readonly categoriaStore = inject(CategoriaStore);
  private readonly notificationService = inject(NotificationService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  private readonly $rows = computed<LibroRow[]>(() => {
    const nombres = new Map(
      this.categoriaStore.$categorias().map((c) => [c.idCategoria, c.nombreCategoria]),
    );
    return this.libroStore.$libros().map((libro) => ({
      ...libro,
      nombreCategoria: nombres.get(libro.idCategoria) ?? '',
    }));
  });

  protected readonly dataSource = new MatTableDataSource<LibroRow>();
  protected readonly displayedColumns: string[] = [
    'idLibro',
    'foto',
    'tituloLibro',
    'nombreCompletoAutor',
    'isbnLibro',
    'nombreCategoria',
    'disponible',
    'actions',
  ];
  protected readonly $paginator = viewChild(MatPaginator);
  protected readonly $sort = viewChild(MatSort);

  constructor() {
    this.setupFilter();
    this.setupTableEffect();
    this.setupNotificationEffect();
  }

  // Solo busca en las columnas visibles (no en idCategoria ni en la URL de la foto)
  private setupFilter() {
    this.dataSource.filterPredicate = (row, filterValue) =>
      [
        row.idLibro,
        row.tituloLibro,
        row.nombreCompletoAutor,
        row.isbnLibro,
        row.nombreCategoria,
        row.disponible,
      ].some((value) => String(value).toLowerCase().includes(filterValue));
  }

  private setupTableEffect() {
    effect(() => {
      const data = this.$rows();
      const p = this.$paginator();
      const s = this.$sort();

      this.dataSource.data = data;
      this.dataSource.paginator = p;
      this.dataSource.sort = s;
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

  openDialog(idLibro: number | null = null) {
    this.dialog
      .open<LibroEditComponent, LibroDialogData, boolean>(LibroEditComponent, {
        data: { idLibro },
        width: '520px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .pipe(filter((guardado) => guardado === true))
      .subscribe(() => {
        this.libroStore.reload();
        this.notificationService.notify(idLibro !== null ? 'ACTUALIZADO!!' : 'CREADO!!');
      });
  }

  delete(idLibro: number) {
    this.dialog
      .open(ConfirmDialogComponent)
      .afterClosed()
      .pipe(
        filter((confirmado) => confirmado === true),
        switchMap(() => this.libroService.delete(idLibro)),
      )
      .subscribe({
        next: () => {
          this.libroStore.reload();
          this.notificationService.notify('ELIMINADO!!');
        },
        error: (error: HttpErrorResponse) => {
          if (error.status !== 409) throw error;
          this.notificationService.notify('No se puede eliminar: el libro tiene reservas');
        },
      });
  }

  applyFilter(e: Event) {
    const filterValue = (e.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }
}
