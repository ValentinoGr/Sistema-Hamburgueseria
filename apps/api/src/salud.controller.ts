// GET /api/salud: el hosting (Render, Railway) lo consulta cada tanto para saber si la API está viva.
// No toca la base a propósito: así no la mantiene despierta (Neon gratis se apaga sola cuando no se usa).
import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { Publico } from './auth/decoradores/publico.decorator.js';

@Controller('salud')
export class SaludController {
  @Publico()
  @SkipThrottle()
  @Get()
  salud() {
    return { ok: true };
  }
}
