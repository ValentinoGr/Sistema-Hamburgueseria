// Body de POST /api/usuarios/:id/password (ADMIN): pone una contraseña nueva sin pedir la anterior.
// (Cada usuario cambia la suya con POST /api/auth/cambiar-password.)
import { IsString, MaxLength, MinLength } from 'class-validator';
import { LARGO_MINIMO_PASSWORD } from './crear-usuario.dto.js';

export class ResetearPasswordDto {
  @IsString({ message: 'La contraseña nueva es obligatoria' })
  @MinLength(LARGO_MINIMO_PASSWORD, { message: `La contraseña tiene que tener al menos ${LARGO_MINIMO_PASSWORD} caracteres` })
  @MaxLength(72, { message: 'La contraseña puede tener hasta 72 caracteres' })
  password: string;
}
