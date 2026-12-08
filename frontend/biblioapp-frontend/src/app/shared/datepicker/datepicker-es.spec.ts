import { TestBed } from '@angular/core/testing';
import { DateAdapter } from '@angular/material/core';
import { ES_DATE_FORMATS, EsDateAdapter, provideDatepickerEs } from './datepicker-es';

describe('EsDateAdapter', () => {
  let adapter: EsDateAdapter;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideDatepickerEs()] });
    adapter = TestBed.inject(DateAdapter) as EsDateAdapter;
  });

  it('interpreta dd/MM/yyyy', () => {
    const fecha = adapter.parse('07/12/2026', ES_DATE_FORMATS.parse.dateInput) as Date;
    expect([fecha.getDate(), fecha.getMonth(), fecha.getFullYear()]).toEqual([7, 11, 2026]);
    const corta = adapter.parse('1/2/2026', ES_DATE_FORMATS.parse.dateInput) as Date;
    expect([corta.getDate(), corta.getMonth()]).toEqual([1, 1]);
  });

  it('vacío es null y una fecha imposible o en otro formato es inválida', () => {
    expect(adapter.parse('', null)).toBeNull();
    expect(adapter.isValid(adapter.parse('31/02/2026', null) as Date)).toBe(false);
    expect(adapter.isValid(adapter.parse('2026-12-07', null) as Date)).toBe(false);
  });

  it('muestra la fecha como dd/MM/yyyy', () => {
    expect(adapter.format(new Date(2026, 0, 5), ES_DATE_FORMATS.display.dateInput)).toBe(
      '05/01/2026',
    );
  });

  it('usa nombres en español y la semana empieza el lunes', () => {
    expect(adapter.getMonthNames('long')[0].toLowerCase()).toBe('enero');
    expect(adapter.getFirstDayOfWeek()).toBe(1);
  });
});
