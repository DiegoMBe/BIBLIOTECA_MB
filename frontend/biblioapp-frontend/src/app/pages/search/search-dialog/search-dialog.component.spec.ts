import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ConsultaReserva } from '../../../model/consulta-reserva';
import { SearchDialogComponent } from './search-dialog.component';

const RESERVA: ConsultaReserva = {
  idReserva: 9,
  fechaReserva: '2026-12-07T22:42:24',
  idCliente: 3,
  cliente: 'Ana Pérez',
  libros: [
    {
      idLibro: 8,
      titulo: 'Sapiens',
      autor: 'Autor',
      isbn: '978-0-00-000008-9',
      foto: 'https://x/8.png',
    },
    { idLibro: 10, titulo: 'Sin foto', autor: 'Autor', isbn: '978-0-00-000010-1' },
  ],
};

describe('SearchDialogComponent', () => {
  it('muestra la portada de cada libro con foto y un icono si no tiene', async () => {
    TestBed.configureTestingModule({
      imports: [SearchDialogComponent],
      providers: [{ provide: MAT_DIALOG_DATA, useValue: RESERVA }],
    });
    const fixture = TestBed.createComponent(SearchDialogComponent);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    const imgs = el.querySelectorAll<HTMLImageElement>('img.portada');
    expect(imgs.length).toBe(1);
    expect(imgs[0].getAttribute('src')).toBe('https://x/8.png');
    expect(imgs[0].alt).toBe('Portada de Sapiens');
    expect(el.querySelectorAll('.sin-portada').length).toBe(1);
    expect(el.textContent).toContain('Sin foto');
  });
});
