// GET /api/local/estado (público). Después: editar configuración y horarios (ADMIN).
import { Controller,Get } from "@nestjs/common";
import { LocalService } from "./local.service.js";
import { Publico } from '../auth/decoradores/publico.decorator.js';

@Controller('local')
export class LocalController{
    constructor(private readonly localService:LocalService){}

    @Publico()
    @Get('estado')
    obtenerEstado(){
        return this.localService.obtenerEstado();
    }

    
}