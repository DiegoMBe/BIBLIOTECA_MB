import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { finalize } from 'rxjs';
import { Libro } from '../../../model/libro';
import { LibroService } from '../../../services/libro.service';
import { NotificationService } from '../../../services/notification.service';
import { CategoriaStore } from '../../../store/categorias.store';
import { LibroEditStore } from '../../../store/libro-edit.store';
import { formatIsbn } from '../../forms/isbn-format';
import { LibroForm } from '../../forms/libro.form';

// Mismos límites que valida el backend
const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FOTO_BYTES = 2 * 1024 * 1024;

export interface LibroDialogData {
  idLibro: number | null; // null: alta
}

@Component({
  imports: [
    FormRoot,
    FormField,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
  ],
  selector: 'app-libro-edit',
  styleUrl: './libro-edit.component.css',
  templateUrl: './libro-edit.component.html',
  providers: [LibroForm, LibroEditStore, CategoriaStore],
})
export class LibroEditComponent {
  protected readonly libroForm = inject(LibroForm);
  protected readonly libroEditStore = inject(LibroEditStore);
  private readonly libroService = inject(LibroService);
  private readonly categoriaStore = inject(CategoriaStore);
  private readonly notificationService = inject(NotificationService);
  private readonly data = inject<LibroDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<LibroEditComponent, boolean>>(MatDialogRef);

  protected readonly $id = signal<number | null>(this.data.idLibro);

  protected readonly $idEdit = computed(() => this.$id() !== null);

  // Categorías activas, más la que ya tenga el libro aunque esté inactiva
  protected readonly $categorias = computed(() => {
    const resource = this.libroEditStore.libroResource;
    const actual = resource.hasValue() ? resource.value().idCategoria : null;
    return this.categoriaStore
      .$categorias()
      .filter((c) => c.estadoCategoria || c.idCategoria === actual);
  });

  // Cada diálogo es una instancia nueva, así que siempre empiezan vacíos
  protected readonly $file = signal<File | null>(null);
  protected readonly $fileError = signal('');
  protected readonly $guardando = signal(false);

  // URL temporal del archivo elegido, para verlo antes de subirlo
  private readonly $filePreview = signal('');
  // Vista previa: el archivo elegido o, si no hay, la portada actual
  protected readonly $preview = computed(() => this.$filePreview() || this.libroForm.$model().foto);

  constructor() {
    effect(() => {
      this.libroEditStore.setId(this.$id());
    });

    effect((onCleanup) => {
      const file = this.$file();
      const url = file ? URL.createObjectURL(file) : '';
      this.$filePreview.set(url);
      onCleanup(() => URL.revokeObjectURL(url));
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

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // Permite volver a elegir el mismo archivo
    if (!file) return;

    let error = '';
    if (!TIPOS_FOTO.includes(file.type)) {
      error = 'Formato no admitido: usa JPEG, PNG o WebP';
    } else if (file.size > MAX_FOTO_BYTES) {
      error = 'El archivo supera los 2 MB';
    }

    this.$fileError.set(error);
    this.$file.set(error ? null : file);
  }

  operate() {
    // $guardando evita libros duplicados al pulsar Enter varias veces
    if (this.libroForm.isInvalid() || this.$fileError() || this.$guardando()) return;

    const isEdit = this.$idEdit();
    const id = this.$id();
    const libro: Libro = this.libroForm.value();

    const file = this.$file() ?? undefined;
    const operation$ = isEdit
      ? this.libroService.update(id, libro, file)
      : this.libroService.save(libro, file);

    // Mientras se guarda no se puede cerrar: el listado no se enteraría del cambio
    this.setGuardando(true);
    operation$.pipe(finalize(() => this.setGuardando(false))).subscribe({
      next: () => {
        this.dialogRef.close(true);
      },
      // Con 400, 409, 500 o error de red se queda en el formulario para corregir o reintentar
      error: (error: HttpErrorResponse) => {
        if (error.status === 409) {
          this.notificationService.notify(
            'No se puede guardar: el ISBN ya existe o la categoría no es válida',
          );
        } else if (error.status === 400) {
          this.notificationService.notify(
            'No se puede guardar: el archivo o los datos no son válidos',
          );
        } else if (error.status === 0 || error.status >= 500) {
          // status 0: error de red o API apagada
          this.notificationService.notify('No se pudo guardar. Inténtalo de nuevo más tarde');
        } else {
          throw error;
        }
      },
    });
  }

  private setGuardando(guardando: boolean) {
    this.$guardando.set(guardando);
    this.dialogRef.disableClose = guardando;
  }
}
