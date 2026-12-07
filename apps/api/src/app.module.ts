import { Module } from '@nestjs/common';

import { ConfigModule } from '@nestjs/config';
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

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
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
  controllers: [],
  providers: [],
})
export class AppModule {}
