import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import type { Response } from 'express';
import type { AuthRequest, AuthUser } from '../auth/auth.types';
import { CurrentUser, Roles } from '../auth/decorators';
import { clientIp } from '../common/request';
import {
  AsignarLicenciaDto,
  CreateLicenciaDto,
  CreateSoftwareDto,
  LiberarLicenciaDto,
  ListAsignacionesQueryDto,
  ListLicenciasQueryDto,
  ListSoftwareQueryDto,
  ReporteLicenciasQueryDto,
  UpdateLicenciaDto,
  UpdateLicenciaEstadoDto,
  UpdateSoftwareDto,
  UpdateSoftwareEstadoDto,
} from './dto/licencias.dto';
import { LicenciasReportesService } from './licencias-reportes.service';
import { LicenciasService } from './licencias.service';

@Controller('software')
@Roles(Role.CENTRO_MEDICO, Role.ADMIN)
export class SoftwareController {
  constructor(private readonly licencias: LicenciasService) {}

  @Get()
  list(@CurrentUser() actor: AuthUser, @Query() query: ListSoftwareQueryDto) {
    return this.licencias.listSoftware(actor, query);
  }

  @Get(':id')
  get(
    @CurrentUser() actor: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthRequest,
  ) {
    return this.licencias.getSoftware(actor, id, clientIp(req));
  }

  @Post()
  @Roles(Role.CENTRO_MEDICO)
  create(
    @CurrentUser() actor: AuthUser,
    @Body() dto: CreateSoftwareDto,
    @Req() req: AuthRequest,
  ) {
    return this.licencias.createSoftware(actor, dto, clientIp(req));
  }

  @Patch(':id')
  @Roles(Role.CENTRO_MEDICO)
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateSoftwareDto,
    @Req() req: AuthRequest,
  ) {
    return this.licencias.updateSoftware(actor, id, dto, clientIp(req));
  }

  @Patch(':id/estado')
  @Roles(Role.CENTRO_MEDICO)
  setEstado(
    @CurrentUser() actor: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateSoftwareEstadoDto,
    @Req() req: AuthRequest,
  ) {
    return this.licencias.setSoftwareActivo(
      actor,
      id,
      dto.activo,
      dto.motivo,
      clientIp(req),
    );
  }
}

@Controller('licencias')
@Roles(Role.CENTRO_MEDICO, Role.ADMIN)
export class LicenciasController {
  constructor(private readonly licencias: LicenciasService) {}

  @Get()
  list(@CurrentUser() actor: AuthUser, @Query() query: ListLicenciasQueryDto) {
    return this.licencias.listLicencias(actor, query);
  }

  @Get(':id')
  get(
    @CurrentUser() actor: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthRequest,
  ) {
    return this.licencias.getLicencia(actor, id, clientIp(req));
  }

  @Post()
  @Roles(Role.CENTRO_MEDICO)
  create(
    @CurrentUser() actor: AuthUser,
    @Body() dto: CreateLicenciaDto,
    @Req() req: AuthRequest,
  ) {
    return this.licencias.createLicencia(actor, dto, clientIp(req));
  }

  @Patch(':id')
  @Roles(Role.CENTRO_MEDICO)
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateLicenciaDto,
    @Req() req: AuthRequest,
  ) {
    return this.licencias.updateLicencia(actor, id, dto, clientIp(req));
  }

  @Patch(':id/estado')
  @Roles(Role.CENTRO_MEDICO)
  setEstado(
    @CurrentUser() actor: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateLicenciaEstadoDto,
    @Req() req: AuthRequest,
  ) {
    return this.licencias.setLicenciaActiva(
      actor,
      id,
      dto.activo,
      dto.motivo,
      clientIp(req),
    );
  }

  @Post(':id/asignar')
  @Roles(Role.CENTRO_MEDICO)
  asignar(
    @CurrentUser() actor: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AsignarLicenciaDto,
    @Req() req: AuthRequest,
  ) {
    return this.licencias.asignar(actor, id, dto, clientIp(req));
  }
}

@Controller('asignaciones-licencia')
@Roles(Role.CENTRO_MEDICO, Role.ADMIN)
export class AsignacionesLicenciaController {
  constructor(private readonly licencias: LicenciasService) {}

  @Get()
  list(
    @CurrentUser() actor: AuthUser,
    @Query() query: ListAsignacionesQueryDto,
  ) {
    return this.licencias.listAsignaciones(actor, query);
  }

  @Post(':id/liberar')
  @Roles(Role.CENTRO_MEDICO)
  liberar(
    @CurrentUser() actor: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: LiberarLicenciaDto,
    @Req() req: AuthRequest,
  ) {
    return this.licencias.liberar(actor, id, dto, clientIp(req));
  }
}

@Controller('reportes')
@Roles(Role.CENTRO_MEDICO, Role.ADMIN)
export class LicenciasReportesController {
  constructor(private readonly reportes: LicenciasReportesService) {}

  @Get('licencias')
  resumen(
    @CurrentUser() actor: AuthUser,
    @Query() query: ReporteLicenciasQueryDto,
  ) {
    return this.reportes.resumen(actor, query);
  }

  @Get('licencias.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async resumenCsv(
    @CurrentUser() actor: AuthUser,
    @Query() query: ReporteLicenciasQueryDto,
    @Res() res: Response,
  ) {
    const csv = await this.reportes.resumenCsv(actor, query);
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="reporte-licencias.csv"',
    );
    res.send(csv);
  }
}
