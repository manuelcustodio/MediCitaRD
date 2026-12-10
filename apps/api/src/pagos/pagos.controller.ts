import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req } from '@nestjs/common';
import { Role } from '@prisma/client';
import type { AuthRequest, AuthUser } from '../auth/auth.types';
import { CurrentUser, Roles } from '../auth/decorators';
import { clientIp } from '../common/request';
import { CrearPagoDto, ListPagosQueryDto } from './dto/pagos.dto';
import { PagosService } from './pagos.service';

@Controller('pagos')
export class PagosController {
  constructor(private readonly pagos: PagosService) {}

  @Get()
  @Roles(Role.PACIENTE, Role.CENTRO_MEDICO, Role.ADMIN)
  list(@CurrentUser() actor: AuthUser, @Query() query: ListPagosQueryDto) {
    return this.pagos.list(actor, query);
  }

  @Get('cita/:citaId')
  @Roles(Role.PACIENTE, Role.CENTRO_MEDICO, Role.ADMIN)
  estadoCita(
    @CurrentUser() actor: AuthUser,
    @Param('citaId', new ParseUUIDPipe()) citaId: string,
  ) {
    return this.pagos.estadoCita(actor, citaId);
  }

  @Get(':id')
  @Roles(Role.PACIENTE, Role.CENTRO_MEDICO, Role.ADMIN)
  get(
    @CurrentUser() actor: AuthUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.pagos.get(actor, id);
  }

  @Post()
  @Roles(Role.PACIENTE)
  crear(
    @CurrentUser() actor: AuthUser,
    @Body() dto: CrearPagoDto,
    @Req() req: AuthRequest,
  ) {
    return this.pagos.crear(actor, dto, clientIp(req));
  }
}
