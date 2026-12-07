// Bodies para cambiar la contraseña propia o resetear la de otro (ADMIN).
import { IsString, MaxLength, MinLength } from 'class-validator';
import { LARGO_MINIMO_PASSWORD } from './crear-usuario.dto.js';

// PATCH /api/usuarios/:id/password (ADMIN): pone una contraseña nueva sin pedir la anterior
export class ResetearPasswordDto {
  @IsString({ message: 'La contraseña nueva es obligatoria' })
  @MinLength(LARGO_MINIMO_PASSWORD, { message: `La contraseña tiene que tener al menos ${LARGO_MINIMO_PASSWORD} caracteres` })
  @MaxLength(72, { message: 'La contraseña puede tener hasta 72 caracteres' })
  passwordNueva: string;
}

// PATCH /api/usuarios/yo/password (cualquiera logueado): pide la actual
export class CambiarPasswordDto extends ResetearPasswordDto {
  @IsString({ message: 'La contraseña actual es obligatoria' })
  @MinLength(1, { message: 'La contraseña actual es obligatoria' })
  passwordActual: string;
}
