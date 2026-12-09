import { Module } from '@nestjs/common';
import {
  AsignacionesLicenciaController,
  LicenciasController,
  LicenciasReportesController,
  SoftwareController,
} from './licencias.controller';
import { LicenciasReportesService } from './licencias-reportes.service';
import { LicenciasService } from './licencias.service';

/** Épica 4: software, licencias, asignaciones y reportes de vigencia/uso. */
@Module({
  controllers: [
    SoftwareController,
    LicenciasController,
    AsignacionesLicenciaController,
    LicenciasReportesController,
  ],
  providers: [LicenciasService, LicenciasReportesService],
})
export class LicenciasModule {}
