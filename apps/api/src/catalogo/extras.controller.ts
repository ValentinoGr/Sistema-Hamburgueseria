// Opciones de personalización: extras (/api/extras), tamaños (/api/tamanos) e ingredientes (/api/ingredientes).
// Los tres tienen GET (todos, también los dados de baja), POST y PATCH. No se borran: la baja es { activo: false }.
import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Rol } from '@hamburgueseria/shared';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import { CatalogoService } from './catalogo.service.js';
import {
  ActualizarExtraDto,
  ActualizarIngredienteDto,
  ActualizarTamanoDto,
  CrearExtraDto,
  CrearIngredienteDto,
  CrearTamanoDto,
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

  // Editar nombre/precio, pausarlo por hoy (disponible: false) o darlo de baja (activo: false)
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

  @Post()
  crear(@Body() datos: CrearTamanoDto) {
    return this.catalogo.crearTamano(datos);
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

  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() datos: ActualizarIngredienteDto) {
    return this.catalogo.actualizarIngrediente(id, datos);
  }
}
