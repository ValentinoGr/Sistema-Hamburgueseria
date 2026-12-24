// Query de GET /api/pedidos: ?estado=A,B &desde=YYYY-MM-DD&hasta=YYYY-MM-DD (o ?fecha=YYYY-MM-DD).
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

  // Un solo día comercial. Si no viene (ni desde/hasta), se usa hoy.
  @IsOptional()
  @EsFecha()
  fecha?: string;

  // Rango de días comerciales, las dos puntas incluidas (listado del admin). Tienen prioridad sobre fecha.
  @IsOptional()
  @EsFecha({ message: 'desde tiene que tener el formato YYYY-MM-DD' })
  desde?: string;

  @IsOptional()
  @EsFecha({ message: 'hasta tiene que tener el formato YYYY-MM-DD' })
  hasta?: string;
}
