// Módulo de pedidos. Usa LocalModule (¿está abierto? / día comercial) y TiempoRealModule (avisos en vivo).
import { Module } from '@nestjs/common';
import { LocalModule } from '../local/local.module.js';
import { TiempoRealModule } from '../tiempo-real/tiempo-real.module.js';
import { PedidosController } from './pedidos.controller.js';
import { PedidosService } from './pedidos.service.js';

@Module({
  imports: [LocalModule, TiempoRealModule],
  controllers: [PedidosController],
  providers: [PedidosService],
})
export class PedidosModule {}
