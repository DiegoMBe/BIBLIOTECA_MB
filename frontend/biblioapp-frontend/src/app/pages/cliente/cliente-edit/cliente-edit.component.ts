import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { finalize } from 'rxjs';
import { Cliente } from '../../../model/cliente';
import { ClienteService } from '../../../services/cliente.service';
import { NotificationService } from '../../../services/notification.service';
import { ClienteEditStore } from '../../../store/cliente-edit.store';
import { ClienteForm } from '../../forms/cliente.form';

export interface ClienteDialogData {
  idCliente: number | null; // null: alta
}

@Component({
  imports: [
    FormRoot,
    FormField,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
  ],
  selector: 'app-cliente-edit',
  styleUrl: './cliente-edit.component.css',
  templateUrl: './cliente-edit.component.html',
  providers: [ClienteForm, ClienteEditStore],
})
export class ClienteEditComponent {
  protected readonly clienteForm = inject(ClienteForm);
  protected readonly clienteEditStore = inject(ClienteEditStore);
  private readonly clienteService = inject(ClienteService);
  private readonly notificationService = inject(NotificationService);
  private readonly data = inject<ClienteDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<ClienteEditComponent, boolean>>(MatDialogRef);

  protected readonly $id = signal<number | null>(this.data.idCliente);

  protected readonly $idEdit = computed(() => this.$id() !== null);

  protected readonly $guardando = signal(false);

  constructor() {
    effect(() => {
      this.clienteEditStore.setId(this.$id());
    });

    effect(() => {
      if (this.clienteEditStore.clienteResource.hasValue()) {
        this.clienteForm.patch(this.clienteEditStore.clienteResource.value());
      }
    });
  }

  operate() {
    if (this.clienteForm.isInvalid() || this.$guardando()) return;

    const isEdit = this.$idEdit();
    const id = this.$id();
    const cliente: Cliente = this.clienteForm.value();

    const operation$ = isEdit
      ? this.clienteService.update(id, cliente)
      : this.clienteService.save(cliente);

    // Mientras se guarda no se puede cerrar: el listado no se enteraría del cambio
    this.setGuardando(true);
    operation$.pipe(finalize(() => this.setGuardando(false))).subscribe({
      next: () => {
        this.dialogRef.close(true);
      },
      // Con 409 se queda en el formulario para corregir los datos
      error: (error: HttpErrorResponse) => {
        if (error.status !== 409) throw error;
        this.notificationService.notify('No se puede guardar: la cédula o el email ya existen');
      },
    });
  }

  private setGuardando(guardando: boolean) {
    this.$guardando.set(guardando);
    this.dialogRef.disableClose = guardando;
  }
}
