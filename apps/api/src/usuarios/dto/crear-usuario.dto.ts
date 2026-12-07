// Body para crear un usuario: { nombre, email, password, rol }.
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { Rol } from '@hamburgueseria/shared';
import { recortar } from '../../comun/validadores.js';

// El email se guarda siempre en minúsculas (el login también lo pasa a minúsculas)
export const normalizarEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export const LARGO_MINIMO_PASSWORD = 8;

export class CrearUsuarioDto {
  @Transform(recortar)
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(80, { message: 'El nombre puede tener hasta 80 caracteres' })
  nombre: string;

  @Transform(normalizarEmail)
  @IsEmail({}, { message: 'El email no es válido' })
  @MaxLength(120, { message: 'El email puede tener hasta 120 caracteres' })
  email: string;

  @IsString({ message: 'La contraseña es obligatoria' })
  @MinLength(LARGO_MINIMO_PASSWORD, { message: `La contraseña tiene que tener al menos ${LARGO_MINIMO_PASSWORD} caracteres` })
  @MaxLength(72, { message: 'La contraseña puede tener hasta 72 caracteres' })
  password: string;

  @IsEnum(Rol, { message: 'El rol tiene que ser ADMIN, CAJA o COCINA' })
  rol: Rol;
}
