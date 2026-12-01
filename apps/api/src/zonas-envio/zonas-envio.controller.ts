import { ZonasEnvioService } from "./zonas-envio.service.js";
import { Controller,Get } from "@nestjs/common";
import { Publico } from '../auth/decoradores/publico.decorator.js';

@Controller('zonas-envio')
export class ZonasEnvioController{
    constructor(private readonly zonasEnvioService:ZonasEnvioService){}

    @Publico()
    @Get()
    listar(){
        return this.zonasEnvioService.listarActivas();
    }
}
