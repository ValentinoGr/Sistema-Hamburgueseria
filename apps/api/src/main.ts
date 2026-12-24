import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';
import { crearValidationPipe } from './comun/validacion.js';
import { AdaptadorSocketIo, origenesPermitidos } from './comun/origenes.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  // Quién puede llamar a la API desde el navegador: FRONT_URL del .env (en desarrollo, Vite en el 5173)
  const origenes = origenesPermitidos(config.get<string>('FRONT_URL'));

  app.setGlobalPrefix('api'); // todas las rutas empiezan con /api
  app.enableCors({ origin: origenes });
  app.useWebSocketAdapter(new AdaptadorSocketIo(app, origenes)); // mismo CORS para Socket.io
  app.useGlobalPipes(crearValidationPipe());

  await app.listen(config.get<string>('PORT') ?? 3000);
}
await bootstrap();
