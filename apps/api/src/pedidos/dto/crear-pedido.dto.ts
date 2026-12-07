// Body de POST /api/pedidos: datos del cliente, entrega, pago e items (solo ids y cantidades).
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { MedioPago, TipoEntrega } from '@hamburgueseria/shared';
import { recortar } from '../../comun/validadores.js';
import { ItemPedidoDto } from './item-pedido.dto.js';

// Mercado Pago queda para la etapa 2: por ahora solo transferencia o efectivo
export const MEDIOS_DE_PAGO_HABILITADOS: MedioPago[] = [MedioPago.TRANSFERENCIA, MedioPago.EFECTIVO];

export class CrearPedidoDto {
  @Transform(recortar)
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(80, { message: 'El nombre puede tener hasta 80 caracteres' })
  clienteNombre: string;

  @Transform(recortar)
  @IsString({ message: 'El teléfono es obligatorio' })
  @Matches(/^[0-9+\-\s()]{6,20}$/, { message: 'El teléfono no es válido' })
  clienteTelefono: string;

  @IsEnum(TipoEntrega, { message: 'El tipo de entrega tiene que ser DELIVERY o RETIRO' })
  tipoEntrega: TipoEntrega;

  // Zona y dirección solo se exigen si es delivery (si es retiro, se ignoran)
  @ValidateIf((pedido: CrearPedidoDto) => pedido.tipoEntrega === TipoEntrega.DELIVERY)
  @IsInt({ message: 'Elegí una zona de envío' })
  zonaEnvioId?: number | null;

  @ValidateIf((pedido: CrearPedidoDto) => pedido.tipoEntrega === TipoEntrega.DELIVERY)
  @Transform(recortar)
  @IsString({ message: 'La dirección es obligatoria para delivery' })
  @IsNotEmpty({ message: 'La dirección es obligatoria para delivery' })
  @MaxLength(200, { message: 'La dirección puede tener hasta 200 caracteres' })
  direccion?: string | null;

  @IsIn(MEDIOS_DE_PAGO_HABILITADOS, {
    message: 'El medio de pago tiene que ser TRANSFERENCIA o EFECTIVO',
  })
  medioPago: MedioPago;

  @IsArray({ message: 'Los items tienen que ser una lista' })
  @ArrayMinSize(1, { message: 'El pedido tiene que tener al menos un producto' })
  @ArrayMaxSize(30, { message: 'El pedido puede tener hasta 30 items' })
  @ValidateNested({ each: true })
  @Type(() => ItemPedidoDto)
  items: ItemPedidoDto[];
}
