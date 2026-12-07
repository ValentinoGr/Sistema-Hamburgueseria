import { ZonasEnvioService } from "./zonas-envio.service.js";
import { Body, Controller,Get, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { Rol } from '@hamburgueseria/shared';
import { Publico } from '../auth/decoradores/publico.decorator.js';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import { CrearZonaEnvioDto } from "./dto/crear-zona-envio.dto.js";
import { ActualizarZonaEnvioDto } from "./dto/actualizar-zona-envio.dto.js";

@Controller('zonas-envio')
export class ZonasEnvioController{
    constructor(private readonly zonasEnvioService:ZonasEnvioService){}

    // Checkout del cliente: solo las activas
    @Publico()
    @Get()
    listar(){
        return this.zonasEnvioService.listarActivas();
    }

    // Panel del admin: todas
    @Roles(Rol.ADMIN)
    @Get('todas')
    listarTodas() {
        return this.zonasEnvioService.listarTodas();
    }

    @Roles(Rol.ADMIN)
    @Post()
    crear(@Body() datos: CrearZonaEnvioDto) {
        return this.zonasEnvioService.crear(datos);
    }

    @Roles(Rol.ADMIN)
    @Patch(':id')
    actualizar(@Param('id', ParseIntPipe) id: number, @Body() datos: ActualizarZonaEnvioDto) {
        return this.zonasEnvioService.actualizar(id, datos);
    }
}
