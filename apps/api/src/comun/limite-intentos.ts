// Límite de pedidos por IP, para frenar a quien prueba contraseñas sin parar o llena la cocina de pedidos falsos.
// Si alguien se pasa, la API responde 429 con el mensaje de abajo.
import { Injectable, type ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerModuleOptions } from '@nestjs/throttler';

const UN_MINUTO = 60_000;

export const OPCIONES_LIMITE: ThrottlerModuleOptions = {
  // Límite general para todo: alto, para que el uso normal (cocina, caja, admin) nunca lo toque
  throttlers: [{ name: 'default', ttl: UN_MINUTO, limit: 300 }],
  errorMessage: 'Demasiados intentos. Esperá un minuto y probá de nuevo.',
};

// Límites más estrictos para las dos rutas públicas sensibles (se usan con @Throttle en el controller)
export const LIMITE_LOGIN = { default: { ttl: UN_MINUTO, limit: 5 } };
export const LIMITE_PEDIDOS_WEB = { default: { ttl: UN_MINUTO, limit: 10 } };

// Igual que el guard de la librería, pero solo para HTTP: los eventos de Socket.io no se cuentan
@Injectable()
export class GuardiaLimite extends ThrottlerGuard {
  protected override async shouldSkip(contexto: ExecutionContext): Promise<boolean> {
    return contexto.getType() !== 'http';
  }
}
