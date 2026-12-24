// Salas del personal y del cliente; emite pedido:nuevo, pedido:estado y pedido:pago.
//
// Cómo se conecta cada uno (mismo host y puerto que la API, path /socket.io):
//   Personal: io({ auth: { token: '<jwt>' } })  -> entra solo a la sala "personal"
//             recibe 'pedido:nuevo', 'pedido:estado' y 'pedido:pago' con el Pedido completo.
//   Cliente:  io()  y después  socket.emit('seguimiento:unirse', { token: '<tokenSeguimiento>' }, respuesta => ...)
//             recibe 'pedido:estado' con la forma de GET /api/pedidos/seguimiento/:token.
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  type OnGatewayConnection,
} from '@nestjs/websockets';
import { isUUID } from 'class-validator';
import type { Server, Socket } from 'socket.io';
import type { UsuarioSesion } from '@hamburgueseria/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PayloadJwt } from '../auth/payload-jwt.js';
import {
  aPedido,
  aPedidoSeguimiento,
  type PedidoConDetalle,
} from '../pedidos/pedidos.formato.js';

const SALA_PERSONAL = 'personal';
const salaSeguimiento = (token: string) => `seguimiento:${token}`;
const salaUsuario = (id: number) => `usuario:${id}`;

// Respuesta (ack) a 'seguimiento:unirse'
type RespuestaUnirse = { ok: true } | { ok: false; mensaje: string };

@WebSocketGateway() // el CORS lo pone AdaptadorSocketIo (comun/origenes.ts) con FRONT_URL
export class PedidosGateway implements OnGatewayConnection {
  private readonly logger = new Logger(PedidosGateway.name);

  @WebSocketServer()
  private readonly servidor: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  // Se ejecuta cada vez que alguien se conecta.
  // Si trae token, es personal: lo validamos igual que el JwtAuthGuard (firma + usuario activo).
  async handleConnection(cliente: Socket): Promise<void> {
    const auth = cliente.handshake.auth as { token?: unknown } | undefined;
    const token = auth?.token;
    if (token === undefined) {
      return; // cliente anónimo: solo puede unirse a seguimientos
    }

    const usuario = await this.validarToken(token);
    if (!usuario) {
      cliente.emit('error:auth', { mensaje: 'Token inválido, vencido o usuario desactivado' });
      cliente.disconnect(true);
      return;
    }

    (cliente.data as { usuario?: UsuarioSesion }).usuario = usuario;
    await cliente.join([SALA_PERSONAL, salaUsuario(usuario.id)]);
    this.logger.log(`Personal conectado: ${usuario.nombre} (${usuario.rol})`);
  }

  // El cliente se suscribe a su pedido con el token de seguimiento
  @SubscribeMessage('seguimiento:unirse')
  async unirseASeguimiento(
    @ConnectedSocket() cliente: Socket,
    @MessageBody() datos: unknown,
  ): Promise<RespuestaUnirse> {
    const token = (datos as { token?: unknown } | null)?.token;
    if (typeof token !== 'string' || !isUUID(token)) {
      return { ok: false, mensaje: 'Token de seguimiento inválido' };
    }

    const existe = await this.prisma.pedido.findUnique({
      where: { tokenSeguimiento: token },
      select: { id: true },
    });
    if (!existe) {
      return { ok: false, mensaje: 'Pedido no encontrado' };
    }

    await cliente.join(salaSeguimiento(token));
    return { ok: true };
  }

  // ---------- Lo llaman los services ----------

  emitirPedidoNuevo(pedido: PedidoConDetalle): void {
    this.servidor.to(SALA_PERSONAL).emit('pedido:nuevo', aPedido(pedido));
  }

  emitirCambioDeEstado(pedido: PedidoConDetalle): void {
    this.servidor.to(SALA_PERSONAL).emit('pedido:estado', aPedido(pedido));
    this.servidor
      .to(salaSeguimiento(pedido.tokenSeguimiento))
      .emit('pedido:estado', aPedidoSeguimiento(pedido));
  }

  emitirCambioDePago(pedido: PedidoConDetalle): void {
    this.servidor.to(SALA_PERSONAL).emit('pedido:pago', aPedido(pedido));
    // El cliente ve el estado del pago en su pantalla: le mandamos el seguimiento actualizado
    this.servidor
      .to(salaSeguimiento(pedido.tokenSeguimiento))
      .emit('pedido:estado', aPedidoSeguimiento(pedido));
  }

  // Al desactivar un usuario: cortarle las conexiones abiertas en el momento
  desconectarUsuario(usuarioId: number): void {
    this.servidor.in(salaUsuario(usuarioId)).disconnectSockets(true);
  }

  private async validarToken(token: unknown): Promise<UsuarioSesion | null> {
    if (typeof token !== 'string') {
      return null;
    }
    try {
      const payload = await this.jwt.verifyAsync<PayloadJwt>(token);
      const usuario = await this.prisma.usuario.findUnique({
        where: { id: payload.sub },
        select: { id: true, nombre: true, email: true, rol: true, activo: true },
      });
      if (!usuario || !usuario.activo) {
        return null;
      }
      return { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol };
    } catch {
      return null;
    }
  }
}
