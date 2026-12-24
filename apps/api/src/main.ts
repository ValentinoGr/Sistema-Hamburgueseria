import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { crearValidationPipe } from './comun/validacion.js';
import { AdaptadorSocketIo, origenesPermitidos } from './comun/origenes.js';

// En producción, un JWT_SECRET corto se puede adivinar: la API no arranca hasta que se cambie
function validarSecretos(config: ConfigService) {
  const enProduccion = config.get<string>('NODE_ENV') === 'production';
  const secreto = config.get<string>('JWT_SECRET') ?? '';
  if (enProduccion && secreto.length < 32) {
    throw new Error('JWT_SECRET tiene que tener al menos 32 caracteres en producción (ver .env.example)');
  }
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  validarSecretos(config);

  // Quién puede llamar a la API desde el navegador: FRONT_URL del .env (en desarrollo, Vite en el 5173)
  const origenes = origenesPermitidos(config.get<string>('FRONT_URL'));

  // En el hosting la API está detrás de un proxy: así el límite de intentos ve la IP real del cliente
  app.set('trust proxy', 1);
  app.use(helmet()); // cabeceras de seguridad en todas las respuestas
  app.setGlobalPrefix('api'); // todas las rutas empiezan con /api
  app.enableCors({ origin: origenes });
  app.useWebSocketAdapter(new AdaptadorSocketIo(app, origenes)); // mismo CORS para Socket.io
  app.useGlobalPipes(crearValidationPipe());

  await app.listen(config.get<string>('PORT') ?? 3000);
}
await bootstrap();
