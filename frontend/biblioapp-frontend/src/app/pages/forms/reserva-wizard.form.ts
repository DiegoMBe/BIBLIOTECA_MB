import { Service, signal } from '@angular/core';
import { form, required } from '@angular/forms/signals';

// Mismo máximo que valida el ReservaDTO del backend (@Size(max = 10) en detalle)
export const MAX_LIBROS_RESERVA = 10;

// Los libros elegidos viven en el componente ($idsLibros); aquí solo el cliente
interface ReservaWizardModel {
  idCliente: number | null;
}

const emptyReserva = (): ReservaWizardModel => ({
  idCliente: null,
});

@Service({ autoProvided: false })
export class ReservaWizardForm {
  readonly $model = signal<ReservaWizardModel>(emptyReserva());
  readonly $form = form(this.$model, (path) => {
    required(path.idCliente);
  });

  readonly isInvalid = () => this.$form().invalid();

  // Solo se asigna al elegir una opción del autocompletado (o null al editar el texto)
  setCliente(idCliente: number | null) {
    this.$form.idCliente().value.set(idCliente);
  }

  value() {
    return this.$model();
  }

  reset() {
    this.$model.set(emptyReserva());
  }
}
