// Body para cambiar nombre, email, rol o activo. Todo opcional.
import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Rol } from '@hamburgueseria/shared';
import { recortar } from '../../comun/validadores.js';
import { normalizarEmail } from './crear-usuario.dto.js';

export class ActualizarUsuarioDto {
  @IsOptional()
  @Transform(recortar)
  @IsString({ message: 'El nombre tiene que ser texto' })
  @IsNotEmpty({ message: 'El nombre no puede quedar vacío' })
  @MaxLength(80, { message: 'El nombre puede tener hasta 80 caracteres' })
  nombre?: string;

  @IsOptional()
  @Transform(normalizarEmail)
  @IsEmail({}, { message: 'El email no es válido' })
  @MaxLength(120, { message: 'El email puede tener hasta 120 caracteres' })
  email?: string;

  @IsOptional()
  @IsEnum(Rol, { message: 'El rol tiene que ser ADMIN, CAJA o COCINA' })
  rol?: Rol;

  // false = desactivado (nunca se borra). Su token deja de servir al instante.
  @IsOptional()
  @IsBoolean({ message: 'activo tiene que ser true o false' })
  activo?: boolean;
}
