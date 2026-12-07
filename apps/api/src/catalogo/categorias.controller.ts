// ABM de categorías: GET/POST /api/categorias, PATCH /api/categorias/:id (no se borran: activa = false).
import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Rol } from '@hamburgueseria/shared';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import { CatalogoService } from './catalogo.service.js';
import { ActualizarCategoriaDto, CrearCategoriaDto } from './dto/categoria.dto.js';

@Roles(Rol.ADMIN)
@Controller('categorias')
export class CategoriasController {
  constructor(private readonly catalogo: CatalogoService) {}

  @Get()
  listar() {
    return this.catalogo.listarCategorias();
  }

  @Post()
  crear(@Body() datos: CrearCategoriaDto) {
    return this.catalogo.crearCategoria(datos);
  }

  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() datos: ActualizarCategoriaDto) {
    return this.catalogo.actualizarCategoria(id, datos);
  }
}
