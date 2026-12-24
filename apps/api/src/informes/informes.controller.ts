// Dashboard del día e informes 1 a 8. Todos con ?desde=YYYY-MM-DD&hasta=YYYY-MM-DD (si faltan, hoy),
// salvo dashboard y cierre de caja, que son de un día (?fecha=YYYY-MM-DD).
import { Controller, Get, Query } from '@nestjs/common';
import { Rol } from '@hamburgueseria/shared';
import { Roles } from '../auth/decoradores/roles.decorator.js';
import { InformesService } from './informes.service.js';
import { FechaDto, PeriodoDto } from './dto/periodo.dto.js';

@Roles(Rol.ADMIN)
@Controller('informes')
export class InformesController {
  constructor(private readonly informes: InformesService) {}

  @Get('dashboard')
  dashboard(@Query() query: FechaDto) {
    return this.informes.dashboard(query.fecha);
  }

  // 1
  @Get('resumen')
  resumen(@Query() query: PeriodoDto) {
    return this.informes.resumen(query.desde, query.hasta);
  }

  // 2. La caja también lo usa al cerrar el día (este @Roles reemplaza al de la clase)
  @Roles(Rol.ADMIN, Rol.CAJA)
  @Get('cierre-caja')
  cierreCaja(@Query() query: FechaDto) {
    return this.informes.cierreCaja(query.fecha);
  }

  // 3
  @Get('medios-pago')
  mediosPago(@Query() query: PeriodoDto) {
    return this.informes.porMedioPago(query.desde, query.hasta);
  }

  // 4
  @Get('productos')
  productos(@Query() query: PeriodoDto) {
    return this.informes.productos(query.desde, query.hasta);
  }

  // 5
  @Get('dia-hora')
  diaHora(@Query() query: PeriodoDto) {
    return this.informes.diaHora(query.desde, query.hasta);
  }

  // 6
  @Get('entrega')
  entrega(@Query() query: PeriodoDto) {
    return this.informes.entrega(query.desde, query.hasta);
  }

  // 7
  @Get('tiempos')
  tiempos(@Query() query: PeriodoDto) {
    return this.informes.tiempos(query.desde, query.hasta);
  }

  // 8
  @Get('cancelaciones')
  cancelaciones(@Query() query: PeriodoDto) {
    return this.informes.cancelaciones(query.desde, query.hasta);
  }
}
