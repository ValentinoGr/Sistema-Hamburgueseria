// Bodies para crear/editar extras, tamaños e ingredientes.
import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { recortar } from '../../comun/validadores.js';

const PRECIO_MAXIMO = 10_000_000;

export class CrearExtraDto {
  @Transform(recortar)
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(50, { message: 'El nombre puede tener hasta 50 caracteres' })
  nombre: string;

  @IsInt({ message: 'El precio tiene que ser un número entero (en pesos)' })
  @Min(0, { message: 'El precio no puede ser negativo' })
  @Max(PRECIO_MAXIMO, { message: 'El precio es demasiado alto' })
  precio: number;

  @IsOptional()
  @IsBoolean({ message: 'disponible tiene que ser true o false' })
  disponible?: boolean;
}

export class ActualizarExtraDto {
  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'El nombre tiene que ser texto' })
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  @MaxLength(50, { message: 'El nombre puede tener hasta 50 caracteres' })
  nombre?: string;

  @IsOptional()
  @IsInt({ message: 'El precio tiene que ser un número entero (en pesos)' })
  @Min(0, { message: 'El precio no puede ser negativo' })
  @Max(PRECIO_MAXIMO, { message: 'El precio es demasiado alto' })
  precio?: number;

  @IsOptional()
  @IsBoolean({ message: 'disponible tiene que ser true o false' })
  disponible?: boolean;
}

// Tamaños: solo se edita el adicional (Simple / Doble / Triple son fijos)
export class ActualizarTamanoDto {
  @IsInt({ message: 'El adicional tiene que ser un número entero (en pesos)' })
  @Min(0, { message: 'El adicional no puede ser negativo' })
  @Max(PRECIO_MAXIMO, { message: 'El adicional es demasiado alto' })
  precioAdicional: number;
}

export class CrearIngredienteDto {
  @Transform(recortar)
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(50, { message: 'El nombre puede tener hasta 50 caracteres' })
  nombre: string;
}
