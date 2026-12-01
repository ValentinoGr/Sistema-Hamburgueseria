// POST /api/auth/login y GET /api/auth/yo.
import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import type { UsuarioSesion } from '@hamburgueseria/shared';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { Publico } from './decoradores/publico.decorator.js';
import { UsuarioActual } from './decoradores/usuario-actual.decorator.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Login: devuelve el token y los datos del usuario. Público: todavía no hay token.
  @Publico()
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
}
