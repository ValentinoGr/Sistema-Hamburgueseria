// Módulo del ABM del catálogo (solo ADMIN).
import { Module } from '@nestjs/common';
import { CatalogoService } from './catalogo.service.js';
import { CategoriasController } from './categorias.controller.js';
import { ProductosController } from './productos.controller.js';
import { ExtrasController, IngredientesController, TamanosController } from './extras.controller.js';

@Module({
  controllers: [
    CategoriasController,
    ProductosController,
    ExtrasController,
    TamanosController,
    IngredientesController,
  ],
  providers: [CatalogoService],
})
export class CatalogoModule {}
