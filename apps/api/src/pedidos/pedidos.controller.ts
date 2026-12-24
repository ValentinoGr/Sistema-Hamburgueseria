// POST /api/pedidos, GET /api/pedidos/seguimiento/:token, GET /api/pedidos, PATCH /:id/estado y PATCH /:id/pago.
import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Rol, type UsuarioSesion } from '@hamburgueseria/shared';
import { LIMITE_PEDIDOS_WEB } from '../comun/limite-intentos.js';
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

  // El cliente hace su pedido desde la web (sin cuenta). Hasta 10 por minuto por IP, contra pedidos falsos en masa.
  @Publico()
  @Throttle(LIMITE_PEDIDOS_WEB)
  @Post()
  crear(@Body() datos: CrearPedidoDto) {
    return this.pedidosService.crear(datos);
  }

  // La caja carga a mano un pedido que llegó por teléfono o en el mostrador.
  // Mismo body que la web; queda con origen CAJA y se puede aunque el local esté cerrado o pausado.
  @Roles(Rol.ADMIN, Rol.CAJA)
  @Post('caja')
  crearDesdeCaja(@Body() datos: CrearPedidoDto, @UsuarioActual() usuario: UsuarioSesion) {
    return this.pedidosService.crear(datos, usuario);
  }

  // El cliente sigue su pedido con el token (nunca con id ni número)
  @Publico()
  @Get('seguimiento/:token')
  seguimiento(@Param('token') token: string) {
    return this.pedidosService.obtenerSeguimiento(token);
  }

  // Personal: pedidos por rango de días (hoy por defecto), opcionalmente filtrados por estado
  @Get()
  listar(@Query() filtro: FiltrarPedidosDto) {
    return this.pedidosService.listar(filtro);
  }

  // Cocina: todos los pedidos en curso, de cualquier día. Va antes de ':id' para que "en-curso" no se lea como id.
  @Get('en-curso')
  listarEnCurso() {
    return this.pedidosService.listarEnCurso();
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
