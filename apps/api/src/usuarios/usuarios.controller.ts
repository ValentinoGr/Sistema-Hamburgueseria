// Listar, crear, cambiar rol, activar/desactivar, resetear y cambiar contraseña.
import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Rol, type UsuarioSesion } from '@hamburgueseria/shared';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import { UsuarioActual } from '../auth/decoradores/usuario-actual.decorator.js';
import { UsuariosService } from './usuarios.service.js';
import { CrearUsuarioDto } from './dto/crear-usuario.dto.js';
import { ActualizarUsuarioDto } from './dto/actualizar-usuario.dto.js';
import { CambiarPasswordDto, ResetearPasswordDto } from './dto/cambiar-password.dto.js';

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  // Cualquiera logueado cambia SU contraseña. Va antes de ':id/...' para que "yo" no se lea como id.
  @Patch('yo/password')
  @HttpCode(204)
  cambiarPasswordPropia(@UsuarioActual() yo: UsuarioSesion, @Body() datos: CambiarPasswordDto) {
    return this.usuariosService.cambiarPasswordPropia(yo, datos);
  }

  @Roles(Rol.ADMIN)
  @Get()
  listar() {
    return this.usuariosService.listar();
  }

  @Roles(Rol.ADMIN)
  @Post()
  crear(@Body() datos: CrearUsuarioDto) {
    return this.usuariosService.crear(datos);
  }

  @Roles(Rol.ADMIN)
  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() datos: ActualizarUsuarioDto,
    @UsuarioActual() yo: UsuarioSesion,
  ) {
    return this.usuariosService.actualizar(id, datos, yo);
  }

  @Roles(Rol.ADMIN)
  @Patch(':id/password')
  @HttpCode(204)
  resetearPassword(@Param('id', ParseIntPipe) id: number, @Body() datos: ResetearPasswordDto) {
    return this.usuariosService.resetearPassword(id, datos);
  }
}
