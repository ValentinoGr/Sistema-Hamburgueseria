// POST /api/pedidos, GET /api/pedidos/seguimiento/:token, GET /api/pedidos, PATCH /:id/estado y PATCH /:id/pago.
import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Rol, type UsuarioSesion } from '@hamburgueseria/shared';
import { Publico } from '../auth/decoradores/publico.decorator.js';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import { UsuarioActual } from '../auth/decoradores/usuario-actual.decorator.js';
import { PedidosService } from './pedidos.service.js';
import { CrearPedidoDto } from './dto/crear-pedido.dto.js';
import { CambiarEstadoDto } from './dto/cambiar-estado.dto.js';
import { CambiarPagoDto } from './dto/cambiar-pago.dto.js';
import { FiltrarPedidosDto } from './dto/filtrar-pedidos.dto.js';

@Controller('pedidos')
export class PedidosController {
  constructor(private readonly pedidosService: PedidosService) {}

  // El cliente hace su pedido desde la web (sin cuenta)
  @Publico()
  @Post()
  crear(@Body() datos: CrearPedidoDto) {
    return this.pedidosService.crear(datos);
  }

  // El cliente sigue su pedido con el token (nunca con id ni número)
  @Publico()
  @Get('seguimiento/:token')
  seguimiento(@Param('token') token: string) {
    return this.pedidosService.obtenerSeguimiento(token);
  }

  // Personal: pedidos de un día (hoy por defecto), opcionalmente filtrados por estado
  @Get()
  listar(@Query() filtro: FiltrarPedidosDto) {
    return this.pedidosService.listar(filtro);
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.pedidosService.obtenerPorId(id);
  }

  // Avanzar o cancelar. Las transiciones las valida el back.
  @Patch(':id/estado')
  cambiarEstado(
    @Param('id', ParseIntPipe) id: number,
    @Body() datos: CambiarEstadoDto,
    @UsuarioActual() usuario: UsuarioSesion,
  ) {
    return this.pedidosService.cambiarEstado(id, datos, usuario);
  }

  @Roles(Rol.ADMIN, Rol.CAJA)
  @Patch(':id/pago')
  cambiarPago(
    @Param('id', ParseIntPipe) id: number,
    @Body() datos: CambiarPagoDto,
    @UsuarioActual() usuario: UsuarioSesion,
  ) {
    return this.pedidosService.cambiarPago(id, datos, usuario);
  }
}
