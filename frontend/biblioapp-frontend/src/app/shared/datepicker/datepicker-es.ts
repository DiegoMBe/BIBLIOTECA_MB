import { Injectable, Provider } from '@angular/core';
import {
  DateAdapter,
  MAT_DATE_FORMATS,
  MAT_DATE_LOCALE,
  MatDateFormats,
  NativeDateAdapter,
} from '@angular/material/core';
import { MatDatepickerIntl } from '@angular/material/datepicker';

// Fechas del datepicker en español y en formato dd/MM/yyyy, sin librerías extra (date-fns, moment...).
// NativeDateAdapter interpreta el texto con Date.parse, que no entiende dd/MM/yyyy: por eso se sobrescribe

const FORMATO_INPUT = 'dd/MM/yyyy';
const DD_MM_YYYY = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

const dosDigitos = (n: number) => String(n).padStart(2, '0');

@Injectable()
export class EsDateAdapter extends NativeDateAdapter {
  // Texto escrito por el usuario -> Date. Vacío = null; texto que no es una fecha real = fecha inválida
  override parse(value: unknown, _parseFormat?: unknown): Date | null {
    if (typeof value === 'number') return new Date(value);
    if (typeof value !== 'string' || value.trim() === '') return null;
    const match = DD_MM_YYYY.exec(value.trim());
    if (!match) return this.invalid();
    const [, d, m, y] = match.map(Number);
    const fecha = new Date(y, m - 1, d);
    // Rechaza fechas que no existen (31/02/2026 se convertiría en marzo)
    const existe = fecha.getFullYear() === y && fecha.getMonth() === m - 1 && fecha.getDate() === d;
    return existe ? fecha : this.invalid();
  }

  // Lo que se muestra en el input: dd/MM/yyyy. El resto (calendario) usa Intl con el locale español
  override format(date: Date, displayFormat: object | string): string {
    if (displayFormat === FORMATO_INPUT) {
      return `${dosDigitos(date.getDate())}/${dosDigitos(date.getMonth() + 1)}/${date.getFullYear()}`;
    }
    return super.format(date, displayFormat as object);
  }

  // Semana de lunes a domingo
  override getFirstDayOfWeek(): number {
    return 1;
  }
}

export const ES_DATE_FORMATS: MatDateFormats = {
  parse: { dateInput: FORMATO_INPUT },
  display: {
    dateInput: FORMATO_INPUT,
    monthYearLabel: { year: 'numeric', month: 'short' },
    dateA11yLabel: { year: 'numeric', month: 'long', day: 'numeric' },
    monthYearA11yLabel: { year: 'numeric', month: 'long' },
  },
};

// Textos de los botones y etiquetas del calendario
@Injectable()
export class EsDatepickerIntl extends MatDatepickerIntl {
  override calendarLabel = 'Calendario';
  override openCalendarLabel = 'Abrir calendario';
  override closeCalendarLabel = 'Cerrar calendario';
  override prevMonthLabel = 'Mes anterior';
  override nextMonthLabel = 'Mes siguiente';
  override prevYearLabel = 'Año anterior';
  override nextYearLabel = 'Año siguiente';
  override prevMultiYearLabel = '24 años anteriores';
  override nextMultiYearLabel = '24 años siguientes';
  override switchToMonthViewLabel = 'Elegir fecha';
  override switchToMultiYearViewLabel = 'Elegir mes y año';
  override startDateLabel = 'Fecha inicial';
  override endDateLabel = 'Fecha final';
  override comparisonDateLabel = 'Rango de comparación';

  override formatYearRangeLabel(start: string, end: string): string {
    return `${start} a ${end}`;
  }
}

// Para los providers del componente que use el datepicker (reemplaza a provideNativeDateAdapter())
export const provideDatepickerEs = (): Provider[] => [
  { provide: MAT_DATE_LOCALE, useValue: 'es-ES' },
  { provide: DateAdapter, useClass: EsDateAdapter },
  { provide: MAT_DATE_FORMATS, useValue: ES_DATE_FORMATS },
  { provide: MatDatepickerIntl, useClass: EsDatepickerIntl },
];
