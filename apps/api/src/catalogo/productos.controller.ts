// ABM de productos, precio y stock del día (disponible), y qué personalizaciones acepta.
// GET/POST /api/productos, GET/PATCH /api/productos/:id. Nunca se borran: activo = false.
import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Rol } from '@hamburgueseria/shared';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import { CatalogoService } from './catalogo.service.js';
import { ActualizarProductoDto, CrearProductoDto } from './dto/producto.dto.js';

@Roles(Rol.ADMIN)
@Controller('productos')
export class ProductosController {
  constructor(private readonly catalogo: CatalogoService) {}

  @Get()
  listar() {
    return this.catalogo.listarProductos();
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.catalogo.obtenerProducto(id);
  }

  @Post()
  crear(@Body() datos: CrearProductoDto) {
    return this.catalogo.crearProducto(datos);
  }

  // Sirve para todo: editar datos, cambiar precio, pausar (disponible: false) o dar de baja (activo: false)
  @Patch(':id')
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() datos: ActualizarProductoDto) {
    return this.catalogo.actualizarProducto(id, datos);
  }
}
