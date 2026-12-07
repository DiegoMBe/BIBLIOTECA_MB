import { Service, signal } from '@angular/core';
import { disabled, form, maxLength, minLength, pattern, required } from '@angular/forms/signals';
import { Cliente } from '../../model/cliente';

// Mismos patrones que valida el ClienteDTO del backend
const NOT_BLANK_PATTERN = /\S/;
const CEDULA_PATTERN = /^\d{10}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const emptyCliente = (): Cliente => ({
  idCliente: null,
  nombres: '',
  apellidos: '',
  cedula: '',
  email: '',
});

@Service({ autoProvided: false })
export class ClienteForm {
  readonly $model = signal<Cliente>(emptyCliente());
  readonly $form = form(this.$model, (path) => {
    disabled(path.idCliente);

    required(path.nombres);
    minLength(path.nombres, 3);
    maxLength(path.nombres, 100);
    pattern(path.nombres, NOT_BLANK_PATTERN);

    required(path.apellidos);
    minLength(path.apellidos, 3);
    maxLength(path.apellidos, 100);
    pattern(path.apellidos, NOT_BLANK_PATTERN);

    required(path.cedula);
    pattern(path.cedula, CEDULA_PATTERN);

    required(path.email);
    maxLength(path.email, 100);
    pattern(path.email, EMAIL_PATTERN);
  });

  readonly isInvalid = () => this.$form().invalid();

  patch(cliente: Cliente) {
    this.$model.set(cliente);
  }

  value() {
    return this.$model();
  }

  reset() {
    this.$model.set(emptyCliente());
  }
}
