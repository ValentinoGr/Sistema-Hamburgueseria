// Bodies para crear/editar categorías.
import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { recortar } from '../../comun/validadores.js';

export class CrearCategoriaDto {
  @Transform(recortar)
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(50, { message: 'El nombre puede tener hasta 50 caracteres' })
  nombre: string;

  @IsOptional()
  @IsInt({ message: 'El orden tiene que ser un número entero' })
  @Min(0, { message: 'El orden no puede ser negativo' })
  orden?: number;
}

export class ActualizarCategoriaDto {
  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'El nombre tiene que ser texto' })
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  @MaxLength(50, { message: 'El nombre puede tener hasta 50 caracteres' })
  nombre?: string;

  @IsOptional()
  @IsInt({ message: 'El orden tiene que ser un número entero' })
  @Min(0, { message: 'El orden no puede ser negativo' })
  orden?: number;

  // false = la categoría (y sus productos) desaparecen de la carta
  @IsOptional()
  @IsBoolean({ message: 'activa tiene que ser true o false' })
  activa?: boolean;
}
