// POST /api/auth/login, GET /api/auth/yo y POST /api/auth/cambiar-password.
import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { LIMITE_LOGIN } from '../comun/limite-intentos.js';
import type { UsuarioSesion } from '@hamburgueseria/shared';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { CambiarPasswordDto } from './dto/cambiar-password.dto.js';
import { Publico } from './decoradores/publico.decorator.js';
import { UsuarioActual } from './decoradores/usuario-actual.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Login: devuelve el token, cuándo vence y los datos del usuario. Público: todavía no hay token.
  // Hasta 5 intentos por minuto por IP, para que no se puedan probar contraseñas sin parar.
  @Publico()
  @Throttle(LIMITE_LOGIN)
  @Post('login')
  @HttpCode(200)
  login(@Body() datos: LoginDto) {
    return this.authService.login(datos.email, datos.password);
  }

  // Quién soy: el front lo usa al recargar la página para saber si la sesión sigue viva.
  // Requiere token (no tiene @Publico).
  @Get('yo')
  yo(@UsuarioActual() usuario: UsuarioSesion): UsuarioSesion {
    return usuario;
  }

  // Cualquier usuario logueado cambia SU contraseña (tiene que saber la actual)
  @Post('cambiar-password')
  @HttpCode(204)
  cambiarPassword(@UsuarioActual() usuario: UsuarioSesion, @Body() datos: CambiarPasswordDto) {
    return this.authService.cambiarPassword(usuario.id, datos.passwordActual, datos.passwordNueva);
  }
}
