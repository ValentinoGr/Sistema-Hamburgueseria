// Módulo de WebSockets (Socket.io). Exporta el gateway para que pedidos y usuarios emitan eventos.
import { Module } from '@nestjs/common';
import { PedidosGateway } from './pedidos.gateway.js';

@Module({
  providers: [PedidosGateway],
  exports: [PedidosGateway],
})
export class TiempoRealModule {}
