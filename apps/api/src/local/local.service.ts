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
        // abierto = dentro del horario. aceptaPedidos = abierto y sin pausa (es lo que habilita pedir)
        const abierto = estaEnHorario(horarios, momentoEnArgentina());

        return{
                abierto,
                pedidosPausados: config.pedidosPausados,
                aceptaPedidos: abierto && !config.pedidosPausados,
                nombreLocal: config.nombreLocal,
                telefono: config.telefono,
                aliasTransferencia: config.aliasTransferencia,
                cbu: config.cbu,
                minutosAlerta: config.minutosAlerta,
                horarios,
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

    // Cambia solo los campos que vinieron en el body.
    // Si vienen "horarios", reemplazan a TODOS los anteriores (todo en una transacción).
    async actualizarConfiguracion(datos: ActualizarConfiguracionDto): Promise<ConfiguracionLocal> {
        const { horarios, ...campos } = datos;
        if (horarios) {
            validarHorarios(horarios);
        }

        await this.prisma.$transaction(async (tx) => {
            await tx.configuracionLocal.update({ where: { id: 1 }, data: campos });
            if (horarios) {
                await tx.horarioAtencion.deleteMany({ where: { configuracionId: 1 } });
                await tx.horarioAtencion.createMany({
                    data: horarios.map(({ diaSemana, abre, cierra }) => ({ diaSemana, abre, cierra, configuracionId: 1 })),
                });
            }
        });
        return this.obtenerConfiguracion();
    }

    // PUT /api/local/horarios: lo mismo, solo con los horarios
    reemplazarHorarios(horarios: HorarioDto[]): Promise<ConfiguracionLocal> {
        return this.actualizarConfiguracion({ horarios });
    }
}

// Un turno no puede abrir y cerrar a la misma hora (si cierra antes de abrir, cruza la medianoche y está bien)
function validarHorarios(horarios: HorarioDto[]): void {
    const errores = horarios.flatMap((horario, indice) =>
        horario.abre === horario.cierra
            ? [{ campo: `horarios.${indice}.cierra`, mensaje: 'La hora de cierre no puede ser igual a la de apertura' }]
            : [],
    );
    if (errores.length > 0) {
        throw new BadRequestException({ statusCode: 400, message: 'Datos inválidos', errors: errores });
    }
}
