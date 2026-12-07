import { Service, signal } from '@angular/core';
import {
  disabled,
  form,
  maxLength,
  min,
  pattern,
  required,
  validate,
} from '@angular/forms/signals';
import { Libro } from '../../model/libro';

// Mismos patrones que valida el LibroDTO del backend
const NOT_BLANK_PATTERN = /\S/;
const ISBN_PATTERN = /^(?:(?:\d-?){9}[\dX]|(?:\d-?){12}\d)$/;

const emptyLibro = (): Libro => ({
  idLibro: null,
  idCategoria: null,
  tituloLibro: '',
  nombreCompletoAutor: '',
  isbnLibro: '',
  foto: '',
  disponible: 10,
});

@Service({ autoProvided: false })
export class LibroForm {
  readonly $model = signal<Libro>(emptyLibro());
  readonly $form = form(this.$model, (path) => {
    disabled(path.idLibro);

    required(path.idCategoria);

    required(path.tituloLibro);
    maxLength(path.tituloLibro, 255);
    pattern(path.tituloLibro, NOT_BLANK_PATTERN);

    required(path.nombreCompletoAutor);
    maxLength(path.nombreCompletoAutor, 150);
    pattern(path.nombreCompletoAutor, NOT_BLANK_PATTERN);

    required(path.isbnLibro);
    maxLength(path.isbnLibro, 17);
    pattern(path.isbnLibro, ISBN_PATTERN);

    maxLength(path.foto, 250);

    required(path.disponible);
    min(path.disponible, 0);
    validate(path.disponible, ({ value }) =>
      value() === null || Number.isInteger(value()) ? undefined : { kind: 'integer' },
    );
  });

  readonly isInvalid = () => this.$form().invalid();

  patch(libro: Libro) {
    // La API omite foto cuando es nula
    this.$model.set({ ...libro, foto: libro.foto ?? '' });
  }

  value() {
    return this.$model();
  }

  reset() {
    this.$model.set(emptyLibro());
  }
}
