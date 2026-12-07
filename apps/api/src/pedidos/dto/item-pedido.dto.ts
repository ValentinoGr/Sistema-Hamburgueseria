// Un item del pedido: { productoId, tamanoId?, extraIds, sinIngredienteIds, nota?, cantidad }.
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { recortar } from '../../comun/validadores.js';

export class ItemPedidoDto {
  @IsInt({ message: 'El producto es obligatorio' })
  @Min(1, { message: 'El producto no es válido' })
  productoId: number;

  // null o ausente: sin tamaño (si el producto tiene tamaños, se usa el primero)
  @IsOptional()
  @IsInt({ message: 'El tamaño no es válido' })
  @Min(1, { message: 'El tamaño no es válido' })
  tamanoId?: number | null;

  @IsOptional()
  @IsArray({ message: 'Los extras tienen que ser una lista' })
  @ArrayMaxSize(20, { message: 'Demasiados extras' })
  @IsInt({ each: true, message: 'Cada extra tiene que ser un id válido' })
  @ArrayUnique({ message: 'Hay extras repetidos' })
  extraIds: number[] = [];

  @IsOptional()
  @IsArray({ message: 'Los ingredientes a sacar tienen que ser una lista' })
  @ArrayMaxSize(20, { message: 'Demasiados ingredientes' })
  @IsInt({ each: true, message: 'Cada ingrediente tiene que ser un id válido' })
  @ArrayUnique({ message: 'Hay ingredientes repetidos' })
  sinIngredienteIds: number[] = [];

  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'La aclaración tiene que ser texto' })
  @MaxLength(200, { message: 'La aclaración puede tener hasta 200 caracteres' })
  nota?: string;

  @IsInt({ message: 'La cantidad tiene que ser un número entero' })
  @Min(1, { message: 'La cantidad mínima es 1' })
  @Max(50, { message: 'La cantidad máxima es 50' })
  cantidad: number;
}
