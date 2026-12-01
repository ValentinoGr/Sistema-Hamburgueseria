import { Controller, Get } from '@nestjs/common';
import { CartaService } from './carta.service.js';
import { Publico } from '../auth/decoradores/publico.decorator.js';

@Controller('carta')
export class CartaController {
  constructor(private readonly cartaService: CartaService) {}

  @Publico()
  @Get()
  obtenerCarta() {
    return this.cartaService.obtenerCarta();
  }
}
