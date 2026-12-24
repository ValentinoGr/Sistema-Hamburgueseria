// Bodies para crear/editar extras, tamaños e ingredientes.
// Ninguno se borra: la baja es { activo: false } y deja de ofrecerse en la carta.
import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { recortar } from '../../comun/validadores.js';

const PRECIO_MAXIMO = 10_000_000;

// ---------- Extras ----------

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

  // Stock del día (pausar por hoy)
  @IsOptional()
  @IsBoolean({ message: 'disponible tiene que ser true o false' })
  disponible?: boolean;

  // Baja lógica
  @IsOptional()
  @IsBoolean({ message: 'activo tiene que ser true o false' })
  activo?: boolean;
}

// ---------- Tamaños ----------

export class CrearTamanoDto {
  @Transform(recortar)
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(30, { message: 'El nombre puede tener hasta 30 caracteres' })
  nombre: string;

  @IsInt({ message: 'El adicional tiene que ser un número entero (en pesos)' })
  @Min(0, { message: 'El adicional no puede ser negativo' })
  @Max(PRECIO_MAXIMO, { message: 'El adicional es demasiado alto' })
  precioAdicional: number;
}

export class ActualizarTamanoDto {
  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'El nombre tiene que ser texto' })
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  @MaxLength(30, { message: 'El nombre puede tener hasta 30 caracteres' })
  nombre?: string;

  @IsOptional()
  @IsInt({ message: 'El adicional tiene que ser un número entero (en pesos)' })
  @Min(0, { message: 'El adicional no puede ser negativo' })
  @Max(PRECIO_MAXIMO, { message: 'El adicional es demasiado alto' })
  precioAdicional?: number;

  @IsOptional()
  @IsBoolean({ message: 'activo tiene que ser true o false' })
  activo?: boolean;
}

// ---------- Ingredientes ----------

export class CrearIngredienteDto {
  @Transform(recortar)
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(50, { message: 'El nombre puede tener hasta 50 caracteres' })
  nombre: string;
}

export class ActualizarIngredienteDto {
  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'El nombre tiene que ser texto' })
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  @MaxLength(50, { message: 'El nombre puede tener hasta 50 caracteres' })
  nombre?: string;

  @IsOptional()
  @IsBoolean({ message: 'activo tiene que ser true o false' })
  activo?: boolean;
}
