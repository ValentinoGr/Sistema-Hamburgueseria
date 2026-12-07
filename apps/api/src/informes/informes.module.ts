// Módulo de dashboard e informes (ADMIN; el cierre de caja también CAJA).
import { Module } from '@nestjs/common';
import { LocalModule } from '../local/local.module.js';
import { InformesController } from './informes.controller.js';
import { InformesService } from './informes.service.js';

@Module({
  imports: [LocalModule],
  controllers: [InformesController],
  providers: [InformesService],
})
export class InformesModule {}
