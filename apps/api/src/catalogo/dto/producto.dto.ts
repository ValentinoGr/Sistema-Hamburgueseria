// Bodies para crear/editar productos.
import { Transform } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { recortar } from '../../comun/validadores.js';

const PRECIO_MAXIMO = 10_000_000;
const noEsNulo = (_: unknown, valor: unknown) => valor !== null && valor !== undefined;

export class CrearProductoDto {
  @IsInt({ message: 'La categoría es obligatoria' })
  @Min(1, { message: 'La categoría no es válida' })
  categoriaId: number;

  @Transform(recortar)
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(80, { message: 'El nombre puede tener hasta 80 caracteres' })
  nombre: string;

  @ValidateIf(noEsNulo)
  @Transform(recortar)
  @IsString({ message: 'La descripción tiene que ser texto' })
  @MaxLength(300, { message: 'La descripción puede tener hasta 300 caracteres' })
  descripcion?: string | null;

  @IsInt({ message: 'El precio tiene que ser un número entero (en pesos)' })
  @Min(0, { message: 'El precio no puede ser negativo' })
  @Max(PRECIO_MAXIMO, { message: 'El precio es demasiado alto' })
  precio: number;

  // URL de la imagen en Cloudinary (o similar). Nunca la imagen en la base.
  @ValidateIf(noEsNulo)
  @IsUrl({ protocols: ['https'], require_protocol: true }, { message: 'La imagen tiene que ser una URL https' })
  @MaxLength(500, { message: 'La URL de la imagen es demasiado larga' })
  imagenUrl?: string | null;

  @IsOptional()
  @IsBoolean({ message: 'disponible tiene que ser true o false' })
  disponible?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'esPersonalizable tiene que ser true o false' })
  esPersonalizable?: boolean;

  @IsOptional()
  @IsInt({ message: 'El orden tiene que ser un número entero' })
  @Min(0, { message: 'El orden no puede ser negativo' })
  orden?: number;

  // Qué puede personalizar el cliente. Si vienen, REEMPLAZAN a los que había.
  @IsOptional()
  @IsArray({ message: 'Los tamaños tienen que ser una lista' })
  @IsInt({ each: true, message: 'Cada tamaño tiene que ser un id válido' })
  @ArrayUnique({ message: 'Hay tamaños repetidos' })
  tamanoIds?: number[];

  @IsOptional()
  @IsArray({ message: 'Los extras tienen que ser una lista' })
  @IsInt({ each: true, message: 'Cada extra tiene que ser un id válido' })
  @ArrayUnique({ message: 'Hay extras repetidos' })
  extraIds?: number[];

  @IsOptional()
  @IsArray({ message: 'Los ingredientes tienen que ser una lista' })
  @IsInt({ each: true, message: 'Cada ingrediente tiene que ser un id válido' })
  @ArrayUnique({ message: 'Hay ingredientes repetidos' })
  ingredienteIds?: number[];
}

// Para editar: todo opcional, más "activo" (baja lógica; los productos nunca se borran)
export class ActualizarProductoDto {
  @IsOptional()
  @IsInt({ message: 'La categoría no es válida' })
  @Min(1, { message: 'La categoría no es válida' })
  categoriaId?: number;

  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'El nombre tiene que ser texto' })
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  @MaxLength(80, { message: 'El nombre puede tener hasta 80 caracteres' })
  nombre?: string;

  @ValidateIf(noEsNulo)
  @Transform(recortar)
  @IsString({ message: 'La descripción tiene que ser texto' })
  @MaxLength(300, { message: 'La descripción puede tener hasta 300 caracteres' })
  descripcion?: string | null;

  @IsOptional()
  @IsInt({ message: 'El precio tiene que ser un número entero (en pesos)' })
  @Min(0, { message: 'El precio no puede ser negativo' })
  @Max(PRECIO_MAXIMO, { message: 'El precio es demasiado alto' })
  precio?: number;

  @ValidateIf(noEsNulo)
  @IsUrl({ protocols: ['https'], require_protocol: true }, { message: 'La imagen tiene que ser una URL https' })
  @MaxLength(500, { message: 'La URL de la imagen es demasiado larga' })
  imagenUrl?: string | null;

  @IsOptional()
  @IsBoolean({ message: 'disponible tiene que ser true o false' })
  disponible?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'esPersonalizable tiene que ser true o false' })
  esPersonalizable?: boolean;

  @IsOptional()
  @IsInt({ message: 'El orden tiene que ser un número entero' })
  @Min(0, { message: 'El orden no puede ser negativo' })
  orden?: number;

  @IsOptional()
  @IsBoolean({ message: 'activo tiene que ser true o false' })
  activo?: boolean;

  @IsOptional()
  @IsArray({ message: 'Los tamaños tienen que ser una lista' })
  @IsInt({ each: true, message: 'Cada tamaño tiene que ser un id válido' })
  @ArrayUnique({ message: 'Hay tamaños repetidos' })
  tamanoIds?: number[];

  @IsOptional()
  @IsArray({ message: 'Los extras tienen que ser una lista' })
  @IsInt({ each: true, message: 'Cada extra tiene que ser un id válido' })
  @ArrayUnique({ message: 'Hay extras repetidos' })
  extraIds?: number[];

  @IsOptional()
  @IsArray({ message: 'Los ingredientes tienen que ser una lista' })
  @IsInt({ each: true, message: 'Cada ingrediente tiene que ser un id válido' })
  @ArrayUnique({ message: 'Hay ingredientes repetidos' })
  ingredienteIds?: number[];
}
