import { httpResource } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Libro } from '../model/libro';
import { LibroService } from '../services/libro.service';

@Service({ autoProvided: false })
export class LibroEditStore {
  private readonly libroService = inject(LibroService);
  readonly $id = signal<number | null>(null);

  private readonly $libroRequest = computed(() => {
    const id = this.$id();
    return id ? `${this.libroService.resourceUrl}/${id}` : null;
  });

  readonly libroResource = httpResource<Libro>(() => this.$libroRequest());

  setId(id: number) {
    this.$id.set(id);
  }
}
