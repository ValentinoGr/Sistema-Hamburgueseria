// Body de POST /api/auth/cambiar-password: { passwordActual, passwordNueva }.
import { IsString, MaxLength, MinLength } from 'class-validator';

export const LARGO_MINIMO_PASSWORD = 8;

export class CambiarPasswordDto {
  @IsString({ message: 'La contraseña actual es obligatoria' })
  @MinLength(1, { message: 'La contraseña actual es obligatoria' })
  passwordActual: string;

  @IsString({ message: 'La contraseña nueva es obligatoria' })
  @MinLength(LARGO_MINIMO_PASSWORD, { message: `La contraseña tiene que tener al menos ${LARGO_MINIMO_PASSWORD} caracteres` })
  @MaxLength(72, { message: 'La contraseña puede tener hasta 72 caracteres' })
  passwordNueva: string;
}
