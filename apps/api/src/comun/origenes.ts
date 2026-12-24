// Orígenes (URLs del front) que pueden llamar a la API y conectarse por Socket.io.
// Salen de FRONT_URL en el .env, separados por coma. En desarrollo: http://localhost:5173.
// En producción: la URL de Vercel (por ejemplo https://hamburgueseria.vercel.app).
import type { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { Server, ServerOptions } from 'socket.io';

export function origenesPermitidos(valor: string | undefined): string[] {
  const origenes = (valor ?? 'http://localhost:5173')
    .split(',')
    .map((origen) => origen.trim().replace(/\/$/, '')) // sin la barra final: el navegador no la manda
    .filter((origen) => origen !== '');
  return origenes.length > 0 ? origenes : ['http://localhost:5173'];
}

// Adaptador de Socket.io con el mismo CORS que la API HTTP.
// (El CORS no se puede poner en @WebSocketGateway porque ahí todavía no se leyó el .env.)
export class AdaptadorSocketIo extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly origenes: string[],
  ) {
    super(app);
  }

  override createIOServer(puerto: number | undefined, opciones?: ServerOptions): Server {
    return super.createIOServer(puerto, { ...opciones, cors: { origin: this.origenes } } as ServerOptions);
  }
}
