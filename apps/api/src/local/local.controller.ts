// GET /api/local/estado (público), y configuración y horarios del local (personal / ADMIN).
import { Body, Controller, Get, Patch, Put } from "@nestjs/common";
import { Rol } from "@hamburgueseria/shared";
import { LocalService } from "./local.service.js";
import { Publico } from '../auth/decoradores/publico.decorator.js';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import { ActualizarConfiguracionDto } from "./dto/actualizar-configuracion.dto.js";
import { ReemplazarHorariosDto } from "./dto/horario.dto.js";

@Controller('local')
export class LocalController{
    constructor(private readonly localService:LocalService){}

    @Publico()
    @Get('estado')
    obtenerEstado(){
        return this.localService.obtenerEstado();
    }

    // Todo el personal: la cocina necesita minutosAlerta
    @Get('configuracion')
    obtenerConfiguracion() {
        return this.localService.obtenerConfiguracion();
    }

    @Roles(Rol.ADMIN)
    @Patch('configuracion')
    actualizarConfiguracion(@Body() datos: ActualizarConfiguracionDto) {
        return this.localService.actualizarConfiguracion(datos);
    }

    @Roles(Rol.ADMIN)
    @Put('horarios')
    reemplazarHorarios(@Body() datos: ReemplazarHorariosDto) {
        return this.localService.reemplazarHorarios(datos.horarios);
    }
}
