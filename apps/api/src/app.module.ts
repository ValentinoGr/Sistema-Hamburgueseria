import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module.js';
import { CartaModule } from './carta/carta.module.js';
import { ZonasEnvioModule } from './zonas-envio/zonas-envio.module.js';
import { LocalModule } from './local/local.module.js';
import { AuthModule } from './auth/auth.module.js';
import { PedidosModule } from './pedidos/pedidos.module.js';
import { TiempoRealModule } from './tiempo-real/tiempo-real.module.js';
import { CatalogoModule } from './catalogo/catalogo.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { InformesModule } from './informes/informes.module.js';
import { SaludController } from './salud.controller.js';
import { GuardiaLimite, OPCIONES_LIMITE } from './comun/limite-intentos.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot(OPCIONES_LIMITE), // límite de pedidos por IP (comun/limite-intentos.ts)
    PrismaModule,
    AuthModule,
    CartaModule,
    ZonasEnvioModule,
    LocalModule,
    TiempoRealModule,
    PedidosModule,
    CatalogoModule,
    UsuariosModule,
    InformesModule,
  ],
  controllers: [SaludController],
  // El límite se chequea en todas las rutas HTTP, antes que el login y los roles
  providers: [{ provide: APP_GUARD, useClass: GuardiaLimite }],
})
export class AppModule {}
