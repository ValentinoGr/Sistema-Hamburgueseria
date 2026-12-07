import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type {ZonaEnvio, ZonaEnvioAdmin} from '@hamburgueseria/shared';
import { PrismaService } from "../prisma/prisma.service.js";
import { esErrorDeUnico } from "../comun/prisma-errores.js";
import type { CrearZonaEnvioDto } from "./dto/crear-zona-envio.dto.js";
import type { ActualizarZonaEnvioDto } from "./dto/actualizar-zona-envio.dto.js";

@Injectable()
export class ZonasEnvioService{
    constructor(private readonly prisma:PrismaService){}


    listarActivas(): Promise<ZonaEnvio[]>{
        return this.prisma.zonaEnvio.findMany({
            where:{activa: true},
            orderBy:{costo:'asc'},
            select:{id:true, nombre:true, costo:true}
        })
    }

    // Panel: todas, también las inactivas
    listarTodas(): Promise<ZonaEnvioAdmin[]> {
        return this.prisma.zonaEnvio.findMany({ orderBy: { costo: 'asc' } });
    }

    async crear(datos: CrearZonaEnvioDto): Promise<ZonaEnvioAdmin> {
        try {
            return await this.prisma.zonaEnvio.create({ data: datos });
        } catch (error) {
            throw esErrorDeUnico(error) ? new ConflictException('Ya existe una zona con ese nombre') : error;
        }
    }

    async actualizar(id: number, datos: ActualizarZonaEnvioDto): Promise<ZonaEnvioAdmin> {
        const existe = await this.prisma.zonaEnvio.count({ where: { id } });
        if (existe === 0) {
            throw new NotFoundException('Zona de envío no encontrada');
        }
        try {
            return await this.prisma.zonaEnvio.update({ where: { id }, data: datos });
        } catch (error) {
            throw esErrorDeUnico(error) ? new ConflictException('Ya existe una zona con ese nombre') : error;
        }
    }
}
