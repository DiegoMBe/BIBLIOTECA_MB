import { Service, signal } from '@angular/core';
import { form, min, validate } from '@angular/forms/signals';

// Un campo (o grupo de campos) por pestaña de la búsqueda de reservas
interface SearchModel {
  idReserva: number | null;
  idCliente: number | null;
  fechaInicio: Date | null;
  fechaFin: Date | null;
  isbn: string;
  titulo: string;
  autor: string;
}

const emptySearch = (): SearchModel => ({
  idReserva: null,
  idCliente: null,
  fechaInicio: null,
  fechaFin: null,
  isbn: '',
  titulo: '',
  autor: '',
});

const conTexto = (valor: string) => valor.trim().length > 0;
const fechaValida = (fecha: Date | null) => fecha instanceof Date && !isNaN(fecha.getTime());

@Service({ autoProvided: false })
export class SearchForm {
  readonly $model = signal<SearchModel>(emptySearch());
  readonly $form = form(this.$model, (path) => {
    min(path.idReserva, 1);
    validate(path.idReserva, ({ value }) =>
      value() === null || Number.isInteger(value()) ? undefined : { kind: 'integer' },
    );
  });

  // Validez de cada pestaña (0 N.º, 1 cliente, 2 fechas, 3 libro): solo cuenta la pestaña activa
  readonly pestanaValida = (pestana: number): boolean => {
    const m = this.$model();
    switch (pestana) {
      case 0:
        return m.idReserva !== null && Number.isInteger(m.idReserva) && m.idReserva > 0;
      case 1:
        return m.idCliente !== null;
      case 2:
        // Basta una de las dos fechas; si están las dos, desde no puede ser posterior a hasta
        return (fechaValida(m.fechaInicio) || fechaValida(m.fechaFin)) && this.rangoFechasValido();
      case 3:
        return conTexto(m.isbn) || conTexto(m.titulo) || conTexto(m.autor);
      case 4:
        // Todas: no tiene campos, siempre se puede buscar
        return true;
      default:
        return false;
    }
  };

  // false solo si hay dos fechas y desde es posterior a hasta
  readonly rangoFechasValido = (): boolean => {
    const { fechaInicio, fechaFin } = this.$model();
    if (!fechaValida(fechaInicio) || !fechaValida(fechaFin)) return true;
    return fechaInicio.getTime() <= fechaFin.getTime();
  };

  // Solo se asigna al elegir una opción del autocompletado (o null al editar el texto)
  setCliente(idCliente: number | null) {
    this.$form.idCliente().value.set(idCliente);
  }

  value() {
    return this.$model();
  }

  reset() {
    this.$model.set(emptySearch());
  }
}
