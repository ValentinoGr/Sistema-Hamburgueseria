// Body para editar una zona: { nombre?, costo?, activa? }.
import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { recortar } from '../../comun/validadores.js';

export class ActualizarZonaEnvioDto {
  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'El nombre tiene que ser texto' })
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  @MaxLength(60, { message: 'El nombre puede tener hasta 60 caracteres' })
  nombre?: string;

  @IsOptional()
  @IsInt({ message: 'El costo tiene que ser un número entero (en pesos)' })
  @Min(0, { message: 'El costo no puede ser negativo' })
  @Max(1_000_000, { message: 'El costo es demasiado alto' })
  costo?: number;

  // false = deja de aparecer en el checkout (no se borra: los pedidos viejos la referencian)
  @IsOptional()
  @IsBoolean({ message: 'activa tiene que ser true o false' })
  activa?: boolean;
}
