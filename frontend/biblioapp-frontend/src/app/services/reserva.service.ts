import { Service } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { Reserva } from '../model/reserva';
import { GenericService } from './generic.service';

// Solo se usa save(): los GET de /v1/reservas devuelven ConsultaReservaDTO, no Reserva
@Service()
export class ReservaService extends GenericService<Reserva> {
  protected override url: string = `${environment.HOST}/v1/reservas`;
}
