// Dashboard del día, resumen por período (1) y cierre de caja (2).
import { Controller, Get, Query } from '@nestjs/common';
import { Rol } from '@hamburgueseria/shared';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import { InformesService } from './informes.service.js';
import { FechaDto, PeriodoDto } from './dto/periodo.dto.js';

@Controller('informes')
export class InformesController {
  constructor(private readonly informesService: InformesService) {}

  // GET /api/informes/dashboard?fecha=YYYY-MM-DD
  @Roles(Rol.ADMIN)
  @Get('dashboard')
  dashboard(@Query() query: FechaDto) {
    return this.informesService.dashboard(query.fecha);
  }

  // GET /api/informes/resumen?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
  @Roles(Rol.ADMIN)
  @Get('resumen')
  resumen(@Query() query: PeriodoDto) {
    return this.informesService.resumen(query.desde, query.hasta);
  }

  // GET /api/informes/cierre-caja?fecha=YYYY-MM-DD (la caja también lo usa al cerrar)
  @Roles(Rol.ADMIN, Rol.CAJA)
  @Get('cierre-caja')
  cierreCaja(@Query() query: FechaDto) {
    return this.informesService.cierreCaja(query.fecha);
  }
}
