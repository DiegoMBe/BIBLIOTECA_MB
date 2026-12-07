import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormField, FormRoot } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Cliente } from '../../../model/cliente';
import { ClienteService } from '../../../services/cliente.service';
import { NotificationService } from '../../../services/notification.service';
import { ClienteEditStore } from '../../../store/cliente-edit.store';
import { ClienteStore } from '../../../store/clientes.store';
import { ClienteForm } from '../../forms/cliente.form';

@Component({
  imports: [
    FormRoot,
    FormField,
    MatInputModule,
    MatFormFieldModule,
    MatButtonModule,
    MatIconModule,
    RouterLink,
  ],
  selector: 'app-cliente-edit',
  styleUrl: './cliente-edit.component.css',
  templateUrl: './cliente-edit.component.html',
  providers: [ClienteForm, ClienteEditStore],
})
export class ClienteEditComponent {
  protected readonly clienteForm = inject(ClienteForm);
  protected readonly clienteEditStore = inject(ClienteEditStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly clienteService = inject(ClienteService);
  private readonly clienteStore = inject(ClienteStore);
  private readonly notificationService = inject(NotificationService);

  private readonly $params = toSignal(this.route.params, { initialValue: {} });

  protected readonly $id = computed(() => {
    const id = this.$params()['id'];
    return id ? Number(id) : null;
  });

  protected readonly $idEdit = computed(() => this.$id() !== null);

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
    if (this.clienteForm.isInvalid()) return;

    const isEdit = this.$idEdit();
    const id = this.$id();
    const cliente: Cliente = this.clienteForm.value();

    const operation$ = isEdit
      ? this.clienteService.update(id, cliente)
      : this.clienteService.save(cliente);

    operation$.subscribe({
      next: () => {
        this.clienteStore.reload();
        this.notificationService.notify(isEdit ? 'ACTUALIZADO!!' : 'CREADO!!');
        this.router.navigate(['pages/cliente']);
      },
      // Con 409 se queda en el formulario para corregir los datos
      error: (error: HttpErrorResponse) => {
        if (error.status !== 409) throw error;
        this.notificationService.notify('No se puede guardar: la cédula o el email ya existen');
      },
    });
  }
}
