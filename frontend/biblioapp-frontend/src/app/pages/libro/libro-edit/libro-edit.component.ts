import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormField, FormRoot } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Libro } from '../../../model/libro';
import { LibroService } from '../../../services/libro.service';
import { NotificationService } from '../../../services/notification.service';
import { CategoriaStore } from '../../../store/categorias.store';
import { LibroEditStore } from '../../../store/libro-edit.store';
import { LibroStore } from '../../../store/libros.store';
import { formatIsbn } from '../../forms/isbn-format';
import { LibroForm } from '../../forms/libro.form';

@Component({
  imports: [
    FormRoot,
    FormField,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    RouterLink,
  ],
  selector: 'app-libro-edit',
  styleUrl: './libro-edit.component.css',
  templateUrl: './libro-edit.component.html',
  providers: [LibroForm, LibroEditStore],
})
export class LibroEditComponent {
  protected readonly libroForm = inject(LibroForm);
  protected readonly libroEditStore = inject(LibroEditStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly libroService = inject(LibroService);
  private readonly libroStore = inject(LibroStore);
  private readonly categoriaStore = inject(CategoriaStore);
  private readonly notificationService = inject(NotificationService);

  private readonly $params = toSignal(this.route.params, { initialValue: {} });

  protected readonly $id = computed(() => {
    const id = this.$params()['id'];
    return id ? Number(id) : null;
  });

  protected readonly $idEdit = computed(() => this.$id() !== null);

  // Categorías activas, más la que ya tenga el libro aunque esté inactiva
  protected readonly $categorias = computed(() => {
    const resource = this.libroEditStore.libroResource;
    const actual = resource.hasValue() ? resource.value().idCategoria : null;
    return this.categoriaStore
      .$categorias()
      .filter((c) => c.estadoCategoria || c.idCategoria === actual);
  });

  constructor() {
    effect(() => {
      this.libroEditStore.setId(this.$id());
    });

    effect(() => {
      if (this.libroEditStore.libroResource.hasValue()) {
        this.libroForm.patch(this.libroEditStore.libroResource.value());
      }
    });
  }

  // Pone los guiones al ISBN mientras se escribe o se pega
  onIsbnInput(event: Event) {
    const input = event.target as HTMLInputElement;
    // El cursor queda tras la misma cantidad de caracteres, sin contar guiones
    let pendientes = input.value.slice(0, input.selectionStart).replace(/[^\dxX]/g, '').length;
    const formateado = formatIsbn(input.value);
    let cursor = 0;
    while (pendientes > 0 && cursor < formateado.length) {
      if (formateado[cursor++] !== '-') pendientes--;
    }

    input.value = formateado;
    input.setSelectionRange(cursor, cursor);
    this.libroForm.$form.isbnLibro().value.set(formateado);
  }

  operate() {
    if (this.libroForm.isInvalid()) return;

    const isEdit = this.$idEdit();
    const id = this.$id();
    const libro: Libro = this.libroForm.value();

    const operation$ = isEdit ? this.libroService.update(id, libro) : this.libroService.save(libro);

    operation$.subscribe({
      next: () => {
        this.libroStore.reload();
        this.notificationService.notify(isEdit ? 'ACTUALIZADO!!' : 'CREADO!!');
        this.router.navigate(['pages/libro']);
      },
      // Con 409 se queda en el formulario para corregir los datos
      error: (error: HttpErrorResponse) => {
        if (error.status !== 409) throw error;
        this.notificationService.notify(
          'No se puede guardar: el ISBN ya existe o la categoría no es válida',
        );
      },
    });
  }
}
