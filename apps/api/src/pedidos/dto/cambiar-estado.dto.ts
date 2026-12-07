// Body de PATCH /:id/estado: { estado, motivoCancelacion?, detalleCancelacion? }.
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';
import { EstadoPedido, MotivoCancelacion } from '@hamburgueseria/shared';
import { recortar } from '../../comun/validadores.js';

export class CambiarEstadoDto {
  @IsEnum(EstadoPedido, { message: 'El estado no es válido' })
  estado: EstadoPedido;

  // Obligatorio solo al cancelar
  @ValidateIf((datos: CambiarEstadoDto) => datos.estado === EstadoPedido.CANCELADO)
  @IsEnum(MotivoCancelacion, { message: 'Para cancelar hay que indicar un motivo válido' })
  motivoCancelacion?: MotivoCancelacion;

  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'El detalle tiene que ser texto' })
  @MaxLength(300, { message: 'El detalle puede tener hasta 300 caracteres' })
  detalleCancelacion?: string;
}
