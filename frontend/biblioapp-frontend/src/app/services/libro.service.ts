import { Service } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { Libro } from '../model/libro';
import { GenericService } from './generic.service';

@Service()
export class LibroService extends GenericService<Libro> {
  protected override url: string = `${environment.HOST}/v1/libros`;

  override save(libro: Libro, file?: File) {
    return this.http.post(this.url, this.toFormData(libro, file));
  }

  override update(id: number, libro: Libro, file?: File) {
    return this.http.put(`${this.url}/${id}`, this.toFormData(libro, file));
  }

  // multipart/form-data: la parte "libro" va como Blob para que lleve Content-Type application/json
  private toFormData(libro: Libro, file?: File) {
    const data = new FormData();
    data.append('libro', new Blob([JSON.stringify(libro)], { type: 'application/json' }));
    if (file) data.append('file', file);
    return data;
  }
}
