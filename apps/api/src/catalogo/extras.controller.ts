// ABM de extras (/api/extras), y los catálogos auxiliares: tamaños (/api/tamanos) e ingredientes (/api/ingredientes).
import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Rol } from '@hamburgueseria/shared';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import { CatalogoService } from './catalogo.service.js';
import {
  ActualizarExtraDto,
  ActualizarTamanoDto,
  CrearExtraDto,
  CrearIngredienteDto,
} from './dto/extra.dto.js';

@Roles(Rol.ADMIN)
@Controller('extras')
export class ExtrasController {
  constructor(private readonly catalogo: CatalogoService) {}

  @Get()
  listar() {
    return this.catalogo.listarExtras();
  }

  @Post()
  crear(@Body() datos: CrearExtraDto) {
    return this.catalogo.crearExtra(datos);
  }

  // Editar nombre/precio o pausarlo (disponible: false)
  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() datos: ActualizarExtraDto) {
    return this.catalogo.actualizarExtra(id, datos);
  }
}

@Roles(Rol.ADMIN)
@Controller('tamanos')
export class TamanosController {
  constructor(private readonly catalogo: CatalogoService) {}

  @Get()
  listar() {
    return this.catalogo.listarTamanos();
  }

  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() datos: ActualizarTamanoDto) {
    return this.catalogo.actualizarTamano(id, datos);
  }
}

@Roles(Rol.ADMIN)
@Controller('ingredientes')
export class IngredientesController {
  constructor(private readonly catalogo: CatalogoService) {}

  @Get()
  listar() {
    return this.catalogo.listarIngredientes();
  }

  @Post()
  crear(@Body() datos: CrearIngredienteDto) {
    return this.catalogo.crearIngrediente(datos);
  }
}
