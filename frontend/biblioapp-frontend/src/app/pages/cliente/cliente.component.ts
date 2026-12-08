import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, viewChild } from '@angular/core';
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
import { Cliente } from '../../model/cliente';
import { ClienteService } from '../../services/cliente.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { ClienteStore } from '../../store/clientes.store';
import { ClienteDialogData, ClienteEditComponent } from './cliente-edit/cliente-edit.component';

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
  providers: [ClienteStore],
  selector: 'app-cliente',
  styleUrl: './cliente.component.css',
  templateUrl: './cliente.component.html',
})
export class ClienteComponent {
  private readonly clienteService = inject(ClienteService);
  private readonly clienteStore = inject(ClienteStore);
  private readonly notificationService = inject(NotificationService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly $clientes = this.clienteStore.$clientes;
  protected readonly dataSource = new MatTableDataSource<Cliente>();
  protected readonly displayedColumns: string[] = [
    'idCliente',
    'nombres',
    'apellidos',
    'cedula',
    'email',
    'actions',
  ];
  protected readonly $paginator = viewChild(MatPaginator);
  protected readonly $sort = viewChild(MatSort);

  constructor() {
    this.setupTableEffect();
    this.setupNotificationEffect();
  }

  private setupTableEffect() {
    effect(() => {
      const data = this.$clientes();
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

  openDialog(idCliente: number | null = null) {
    this.dialog
      .open<ClienteEditComponent, ClienteDialogData, boolean>(ClienteEditComponent, {
        data: { idCliente },
        width: '520px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .pipe(filter((guardado) => guardado === true))
      .subscribe(() => {
        this.clienteStore.reload();
        this.notificationService.notify(idCliente !== null ? 'ACTUALIZADO!!' : 'CREADO!!');
      });
  }

  delete(idCliente: number) {
    this.dialog
      .open(ConfirmDialogComponent)
      .afterClosed()
      .pipe(
        filter((confirmado) => confirmado === true),
        switchMap(() => this.clienteService.delete(idCliente)),
      )
      .subscribe({
        next: () => {
          this.clienteStore.reload();
          this.notificationService.notify('ELIMINADO!!');
        },
        error: (error: HttpErrorResponse) => {
          if (error.status !== 409) throw error;
          this.notificationService.notify('No se puede eliminar: el cliente tiene reservas');
        },
      });
  }

  applyFilter(e: Event) {
    const filterValue = (e.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }
}
