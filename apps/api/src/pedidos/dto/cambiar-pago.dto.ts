// Body de PATCH /:id/pago: { estadoPago }.
import { IsIn } from 'class-validator';
import { EstadoPago } from '@hamburgueseria/shared';

export class CambiarPagoDto {
  @IsIn([EstadoPago.CONFIRMADO, EstadoPago.RECHAZADO], {
    message: 'El estado del pago tiene que ser CONFIRMADO o RECHAZADO',
  })
  estadoPago: 'CONFIRMADO' | 'RECHAZADO';
}
