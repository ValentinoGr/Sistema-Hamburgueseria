// Query de GET /api/pedidos: ?estado=...&fecha=YYYY-MM-DD.
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional } from 'class-validator';
import { EstadoPedido } from '@hamburgueseria/shared';
import { EsFecha } from '../../comun/validadores.js';

export class FiltrarPedidosDto {
  // "NUEVO,EN_PREPARACION" -> ['NUEVO', 'EN_PREPARACION']
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value
          .split(',')
          .map((estado) => estado.trim())
          .filter((estado) => estado !== '')
      : value,
  )
  @IsEnum(EstadoPedido, { each: true, message: 'Algún estado del filtro no es válido' })
  estado?: EstadoPedido[];

  // Día comercial. Si no viene, se usa hoy.
  @IsOptional()
  @EsFecha()
  fecha?: string;
}
