// Body para crear una zona: { nombre, costo }.
import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';
import { recortar } from '../../comun/validadores.js';

export class CrearZonaEnvioDto {
  @Transform(recortar)
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(60, { message: 'El nombre puede tener hasta 60 caracteres' })
  nombre: string;

  @IsInt({ message: 'El costo tiene que ser un número entero (en pesos)' })
  @Min(0, { message: 'El costo no puede ser negativo' })
  @Max(1_000_000, { message: 'El costo es demasiado alto' })
  costo: number;
}
