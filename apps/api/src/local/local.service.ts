// Calcula si el local está abierto (horarios + hora de Argentina) y lee/edita la configuración.
import { BadRequestException, Injectable,InternalServerErrorException } from "@nestjs/common";
import type { ConfiguracionLocal, EstadoLocal } from "@hamburgueseria/shared";
import { PrismaService } from "../prisma/prisma.service.js";
import { momentoEnArgentina } from "../comun/hora-argentina.js";
import { diaComercial } from "../comun/dia-comercial.js";
import { estaEnHorario } from "./horarios.js";
import type { ActualizarConfiguracionDto } from "./dto/actualizar-configuracion.dto.js";
import type { HorarioDto } from "./dto/horario.dto.js";

@Injectable()
export class LocalService{
    constructor (private readonly prisma : PrismaService){}

    async obtenerEstado() : Promise<EstadoLocal>{
        const config = await this.prisma.configuracionLocal.findUnique({
            where: {id:1},
            include: {
                horarios:{orderBy: [{diaSemana: 'asc'},{abre: 'asc'}]},
            },
        });

        if(!config){
        throw new InternalServerErrorException(
            'Falta la configuracion del local. Correr seed'
        );
    }
        const horarios = config.horarios.map(({diaSemana,abre,cierra})=>({
            diaSemana,
            abre,
            cierra,
        }));
        const enHorario = estaEnHorario(horarios, momentoEnArgentina());

        return{
                nombreLocal: config.nombreLocal,
                telefono: config.telefono,
                abierto: enHorario && !config.pedidosPausados,
                enHorario,
                pedidosPausados: config.pedidosPausados,
                horarios,
                aliasTransferencia: config.aliasTransferencia,
                cbu: config.cbu,
        };

    }

    // Configuración completa (panel). La cocina la usa para minutosAlerta.
    async obtenerConfiguracion(): Promise<ConfiguracionLocal> {
        const config = await this.prisma.configuracionLocal.findUnique({
            where: { id: 1 },
            include: { horarios: { orderBy: [{ diaSemana: 'asc' }, { abre: 'asc' }] } },
        });
        if (!config) {
            throw new InternalServerErrorException('Falta la configuracion del local. Correr seed');
        }
        return {
            nombreLocal: config.nombreLocal,
            telefono: config.telefono,
            aliasTransferencia: config.aliasTransferencia,
            cbu: config.cbu,
            minutosAlerta: config.minutosAlerta,
            horaCorteDia: config.horaCorteDia,
            pedidosPausados: config.pedidosPausados,
            horarios: config.horarios.map(({ diaSemana, abre, cierra }) => ({ diaSemana, abre, cierra })),
        };
    }

    // Día comercial de hoy, con la hora de corte configurada
    async hoy(): Promise<string> {
        const config = await this.prisma.configuracionLocal.findUnique({
            where: { id: 1 },
            select: { horaCorteDia: true },
        });
        return diaComercial(config?.horaCorteDia ?? '06:00');
    }

    // Cambia solo los campos que vinieron en el body
    async actualizarConfiguracion(datos: ActualizarConfiguracionDto): Promise<ConfiguracionLocal> {
        await this.prisma.configuracionLocal.update({ where: { id: 1 }, data: datos });
        return this.obtenerConfiguracion();
    }

    // Reemplaza todos los horarios: borra los viejos y crea los nuevos en una transacción
    async reemplazarHorarios(horarios: HorarioDto[]): Promise<ConfiguracionLocal> {
        const errores = horarios.flatMap((horario, indice) =>
            horario.abre === horario.cierra
                ? [{ campo: `horarios.${indice}.cierra`, mensaje: 'La hora de cierre no puede ser igual a la de apertura' }]
                : [],
        );
        if (errores.length > 0) {
            throw new BadRequestException({ statusCode: 400, message: 'Datos inválidos', errors: errores });
        }

        await this.prisma.$transaction([
            this.prisma.horarioAtencion.deleteMany({ where: { configuracionId: 1 } }),
            this.prisma.horarioAtencion.createMany({
                data: horarios.map((horario) => ({ ...horario, configuracionId: 1 })),
            }),
        ]);
        return this.obtenerConfiguracion();
    }
}