import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role, TipoDestinoLicencia } from '@prisma/client';
import { AuditAction } from '../audit/audit-actions';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import {
  AsignarLicenciaDto,
  CreateLicenciaDto,
  CreateSoftwareDto,
  LiberarLicenciaDto,
  ListAsignacionesQueryDto,
  ListLicenciasQueryDto,
  ListSoftwareQueryDto,
  UpdateLicenciaDto,
  UpdateSoftwareDto,
} from './dto/licencias.dto';
import {
  alertasLicencia,
  estadoVigencia,
  hoyRd,
  parseFecha,
  validarAsientoLibre,
  validarAsientos,
  validarDestino,
  validarEquipoDestino,
  validarLiberacion,
  validarLicenciaAsignable,
  validarMedicoDestino,
  validarVentanaLicencia,
  ymd,
} from './licencias-rules';

export const SOFTWARE_AJENO =
  'Acceso denegado: este software pertenece a otro centro.';
export const LICENCIA_AJENA =
  'Acceso denegado: esta licencia pertenece a otro centro.';

const SOFTWARE_INCLUDE = {
  centro: { select: { id: true, fullName: true } },
  _count: { select: { licencias: true } },
} satisfies Prisma.SoftwareInclude;

const LICENCIA_INCLUDE = {
  centro: { select: { id: true, fullName: true } },
  software: {
    select: {
      id: true,
      codigo: true,
      nombre: true,
      proveedor: true,
      categoria: true,
      activo: true,
    },
  },
} satisfies Prisma.LicenciaInclude;

const ASIG_INCLUDE = {
  usuario: { select: { id: true, fullName: true, email: true } },
  medico: { select: { id: true, nombre: true, especialidad: true } },
  equipo: { select: { id: true, codigo: true, nombre: true, numeroSerie: true } },
  licencia: {
    select: {
      id: true,
      codigo: true,
      tipoAsiento: true,
      software: { select: { id: true, codigo: true, nombre: true } },
    },
  },
} satisfies Prisma.AsignacionLicenciaInclude;

@Injectable()
export class LicenciasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ─── Software ──────────────────────────────────────────────────────

  async listSoftware(actor: AuthUser, query: ListSoftwareQueryDto) {
    const where: Prisma.SoftwareWhereInput = {};
    if (actor.role === Role.CENTRO_MEDICO) where.centroId = actor.id;
    else if (query.centroId) where.centroId = query.centroId;
    if (query.categoria) where.categoria = query.categoria;
    if (query.estado === 'activo') where.activo = true;
    if (query.estado === 'inactivo') where.activo = false;
    if (query.texto) {
      const t = { contains: query.texto, mode: 'insensitive' as const };
      where.OR = [{ nombre: t }, { proveedor: t }, { codigo: t }];
    }
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;
    const [total, items] = await Promise.all([
      this.prisma.software.count({ where }),
      this.prisma.software.findMany({
        where,
        include: SOFTWARE_INCLUDE,
        orderBy: [{ nombre: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return {
      total,
      page,
      pageSize,
      items: items.map((s) => ({
        ...s,
        licenciasCount: s._count.licencias,
        _count: undefined,
      })),
    };
  }

  async getSoftware(actor: AuthUser, id: string, ip: string | null) {
    const soft = await this.prisma.software.findUnique({
      where: { id },
      include: {
        ...SOFTWARE_INCLUDE,
        licencias: {
          include: LICENCIA_INCLUDE,
          orderBy: { fechaVencimiento: 'asc' },
        },
      },
    });
    if (!soft) throw new NotFoundException('Software no encontrado.');
    await this.assertSoftwareScope(actor, soft.centroId, soft.codigo, ip);
    const hoy = hoyRd();
    return {
      ...soft,
      licenciasCount: soft.licencias.length,
      licencias: soft.licencias.map((l) => this.licenciaPublica(l, hoy)),
    };
  }

  async createSoftware(
    actor: AuthUser,
    dto: CreateSoftwareDto,
    ip: string | null,
  ) {
    try {
      const soft = await this.prisma.software.create({
        data: {
          centroId: actor.id,
          nombre: dto.nombre.trim(),
          proveedor: dto.proveedor.trim(),
          categoria: dto.categoria,
          descripcion: dto.descripcion?.trim() || null,
        },
        include: SOFTWARE_INCLUDE,
      });
      await this.audit.record({
        action: AuditAction.SOFTWARE_CREADO,
        userId: actor.id,
        detail: `${actor.email} registró software ${soft.codigo} (${soft.nombre})`,
        ip,
      });
      return { ...soft, licenciasCount: 0 };
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException(
          'Ya existe un software con ese nombre en tu centro.',
        );
      }
      throw e;
    }
  }

  async updateSoftware(
    actor: AuthUser,
    id: string,
    dto: UpdateSoftwareDto,
    ip: string | null,
  ) {
    const soft = await this.cargarSoftware(id);
    await this.assertSoftwareScope(actor, soft.centroId, soft.codigo, ip);
    if (actor.role !== Role.CENTRO_MEDICO) {
      throw new ForbiddenException('Solo el centro puede editar su software.');
    }
    try {
      const updated = await this.prisma.software.update({
        where: { id },
        data: {
          nombre: dto.nombre?.trim(),
          proveedor: dto.proveedor?.trim(),
          categoria: dto.categoria,
          descripcion:
            dto.descripcion === undefined
              ? undefined
              : dto.descripcion.trim() || null,
        },
        include: SOFTWARE_INCLUDE,
      });
      await this.audit.record({
        action: AuditAction.SOFTWARE_ACTUALIZADO,
        userId: actor.id,
        detail: `${actor.email} actualizó software ${updated.codigo}`,
        ip,
      });
      return {
        ...updated,
        licenciasCount: updated._count.licencias,
        _count: undefined,
      };
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === 'P2002'
      ) {
        throw new ConflictException(
          'Ya existe un software con ese nombre en tu centro.',
        );
      }
      throw e;
    }
  }

  async setSoftwareActivo(
    actor: AuthUser,
    id: string,
    activo: boolean,
    motivo: string | undefined,
    ip: string | null,
  ) {
    const soft = await this.cargarSoftware(id);
    await this.assertSoftwareScope(actor, soft.centroId, soft.codigo, ip);
    if (actor.role !== Role.CENTRO_MEDICO) {
      throw new ForbiddenException(
        'Solo el centro puede activar o desactivar su software.',
      );
    }
    if (soft.activo === activo) {
      throw new BadRequestException(
        `El software ya está ${activo ? 'activo' : 'inactivo'}.`,
      );
    }
    const updated = await this.prisma.software.update({
      where: { id },
      data: { activo },
      include: SOFTWARE_INCLUDE,
    });
    await this.audit.record({
      action: activo
        ? AuditAction.SOFTWARE_ACTIVADO
        : AuditAction.SOFTWARE_DESACTIVADO,
      userId: actor.id,
      detail: `${actor.email} ${activo ? 'activó' : 'desactivó'} ${updated.codigo}${motivo ? `: ${motivo}` : ''}`,
      ip,
    });
    return {
      ...updated,
      licenciasCount: updated._count.licencias,
      _count: undefined,
    };
  }

  // ─── Licencias ─────────────────────────────────────────────────────

  async listLicencias(actor: AuthUser, query: ListLicenciasQueryDto) {
    const where: Prisma.LicenciaWhereInput = {};
    if (actor.role === Role.CENTRO_MEDICO) where.centroId = actor.id;
    else if (query.centroId) where.centroId = query.centroId;
    if (query.softwareId) where.softwareId = query.softwareId;
    if (query.tipoAsiento) where.tipoAsiento = query.tipoAsiento;
    if (query.texto) {
      const t = { contains: query.texto, mode: 'insensitive' as const };
      where.OR = [
        { codigo: t },
        { clave: t },
        { software: { nombre: t } },
        { software: { codigo: t } },
      ];
    }
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;
    const items = await this.prisma.licencia.findMany({
      where,
      include: LICENCIA_INCLUDE,
      orderBy: [{ fechaVencimiento: 'asc' }, { codigo: 'asc' }],
    });
    const hoy = hoyRd();
    let filtrados = items.map((l) => this.licenciaPublica(l, hoy));
    if (query.estado) {
      const mapa: Record<string, string> = {
        vigente: 'VIGENTE',
        proxima: 'PROXIMA_A_VENCER',
        vencida: 'VENCIDA',
        sin_asientos: 'SIN_ASIENTOS',
        inactiva: 'INACTIVA',
      };
      const wanted = mapa[query.estado];
      if (!wanted) {
        throw new BadRequestException(
          'Estado inválido. Usa vigente, proxima, vencida, sin_asientos o inactiva.',
        );
      }
      filtrados = filtrados.filter((l) => l.estadoVigencia === wanted);
    }
    const total = filtrados.length;
    const slice = filtrados.slice((page - 1) * pageSize, page * pageSize);
    const resumen = {
      vigentes: filtrados.filter((l) => l.estadoVigencia === 'VIGENTE').length,
      proximas: filtrados.filter((l) => l.estadoVigencia === 'PROXIMA_A_VENCER')
        .length,
      vencidas: filtrados.filter((l) => l.estadoVigencia === 'VENCIDA').length,
      sinAsientos: filtrados.filter((l) => l.estadoVigencia === 'SIN_ASIENTOS')
        .length,
    };
    return { total, page, pageSize, resumen, items: slice };
  }

  async getLicencia(actor: AuthUser, id: string, ip: string | null) {
    const lic = await this.prisma.licencia.findUnique({
      where: { id },
      include: {
        ...LICENCIA_INCLUDE,
        asignaciones: {
          include: ASIG_INCLUDE,
          orderBy: { fechaAsignacion: 'desc' },
        },
      },
    });
    if (!lic) throw new NotFoundException('Licencia no encontrada.');
    await this.assertLicenciaScope(actor, lic.centroId, lic.codigo, ip);
    const hoy = hoyRd();
    return {
      ...this.licenciaPublica(lic, hoy),
      asignaciones: lic.asignaciones,
    };
  }

  async createLicencia(
    actor: AuthUser,
    dto: CreateLicenciaDto,
    ip: string | null,
  ) {
    validarAsientos(dto.asientosTotales);
    const inicio = parseFecha(dto.fechaInicio, 'fechaInicio');
    const venc = parseFecha(dto.fechaVencimiento, 'fechaVencimiento');
    validarVentanaLicencia(inicio, venc);

    const soft = await this.cargarSoftware(dto.softwareId);
    if (soft.centroId !== actor.id) {
      await this.deny(actor, SOFTWARE_AJENO, soft.codigo, ip);
    }
    if (!soft.activo) {
      throw new ConflictException(
        `${soft.nombre} está inactivo y no admite nuevas licencias.`,
      );
    }

    const lic = await this.prisma.licencia.create({
      data: {
        softwareId: soft.id,
        centroId: actor.id,
        clave: dto.clave?.trim() || null,
        tipoAsiento: dto.tipoAsiento,
        asientosTotales: dto.asientosTotales,
        fechaInicio: inicio,
        fechaVencimiento: venc,
        costo: dto.costo,
        notas: dto.notas?.trim() || null,
      },
      include: LICENCIA_INCLUDE,
    });
    await this.audit.record({
      action: AuditAction.LICENCIA_CREADA,
      userId: actor.id,
      detail: `${actor.email} registró licencia ${lic.codigo} de ${soft.nombre}`,
      ip,
    });
    return this.licenciaPublica(lic);
  }

  async updateLicencia(
    actor: AuthUser,
    id: string,
    dto: UpdateLicenciaDto,
    ip: string | null,
  ) {
    const lic = await this.cargarLicencia(id);
    await this.assertLicenciaScope(actor, lic.centroId, lic.codigo, ip);
    if (actor.role !== Role.CENTRO_MEDICO) {
      throw new ForbiddenException('Solo el centro puede editar sus licencias.');
    }

    const inicio = dto.fechaInicio
      ? parseFecha(dto.fechaInicio, 'fechaInicio')
      : lic.fechaInicio;
    const venc = dto.fechaVencimiento
      ? parseFecha(dto.fechaVencimiento, 'fechaVencimiento')
      : lic.fechaVencimiento;
    validarVentanaLicencia(inicio, venc);

    if (dto.asientosTotales !== undefined) {
      validarAsientos(dto.asientosTotales);
      if (dto.asientosTotales < lic.asientosUsados) {
        throw new ConflictException(
          `No puedes bajar los asientos totales por debajo de los usados (${lic.asientosUsados}).`,
        );
      }
    }

    const updated = await this.prisma.licencia.update({
      where: { id },
      data: {
        clave: dto.clave === undefined ? undefined : dto.clave.trim() || null,
        asientosTotales: dto.asientosTotales,
        fechaInicio: dto.fechaInicio ? inicio : undefined,
        fechaVencimiento: dto.fechaVencimiento ? venc : undefined,
        costo: dto.costo,
        notas: dto.notas === undefined ? undefined : dto.notas.trim() || null,
      },
      include: LICENCIA_INCLUDE,
    });
    await this.audit.record({
      action: AuditAction.LICENCIA_ACTUALIZADA,
      userId: actor.id,
      detail: `${actor.email} actualizó licencia ${updated.codigo}`,
      ip,
    });
    return this.licenciaPublica(updated);
  }

  async setLicenciaActiva(
    actor: AuthUser,
    id: string,
    activo: boolean,
    motivo: string | undefined,
    ip: string | null,
  ) {
    const lic = await this.cargarLicencia(id);
    await this.assertLicenciaScope(actor, lic.centroId, lic.codigo, ip);
    if (actor.role !== Role.CENTRO_MEDICO) {
      throw new ForbiddenException(
        'Solo el centro puede activar o desactivar sus licencias.',
      );
    }
    if (lic.activo === activo) {
      throw new BadRequestException(
        `La licencia ya está ${activo ? 'activa' : 'inactiva'}.`,
      );
    }
    const updated = await this.prisma.licencia.update({
      where: { id },
      data: { activo },
      include: LICENCIA_INCLUDE,
    });
    await this.audit.record({
      action: activo
        ? AuditAction.LICENCIA_ACTIVADA
        : AuditAction.LICENCIA_DESACTIVADA,
      userId: actor.id,
      detail: `${actor.email} ${activo ? 'activó' : 'desactivó'} ${updated.codigo}${motivo ? `: ${motivo}` : ''}`,
      ip,
    });
    return this.licenciaPublica(updated);
  }

  // ─── Asignaciones ──────────────────────────────────────────────────

  async listAsignaciones(actor: AuthUser, query: ListAsignacionesQueryDto) {
    const where: Prisma.AsignacionLicenciaWhereInput = {};
    if (actor.role === Role.CENTRO_MEDICO) where.centroId = actor.id;
    else if (query.centroId) where.centroId = query.centroId;
    if (query.licenciaId) where.licenciaId = query.licenciaId;
    if (query.tipoDestino) where.tipoDestino = query.tipoDestino;
    if (query.estado === 'activa') where.activa = true;
    if (query.estado === 'liberada') where.activa = false;
    if (query.texto) {
      const t = { contains: query.texto, mode: 'insensitive' as const };
      where.OR = [
        { codigo: t },
        { area: t },
        { medico: { nombre: t } },
        { equipo: { nombre: t } },
        { licencia: { codigo: t } },
        { licencia: { software: { nombre: t } } },
      ];
    }
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;
    const [total, items] = await Promise.all([
      this.prisma.asignacionLicencia.count({ where }),
      this.prisma.asignacionLicencia.findMany({
        where,
        include: ASIG_INCLUDE,
        orderBy: [{ fechaAsignacion: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return { total, page, pageSize, items };
  }

  /** N3–N7, N10: asignar asiento con bloqueo de fila. */
  async asignar(
    actor: AuthUser,
    licenciaId: string,
    dto: AsignarLicenciaDto,
    ip: string | null,
  ) {
    if (actor.role !== Role.CENTRO_MEDICO) {
      throw new ForbiddenException('Solo el centro puede asignar licencias.');
    }
    const hoy = hoyRd();

    const asig = await this.prisma.$transaction(
      async (tx) => {
        const locked = await tx.$queryRaw<
          { id: string }[]
        >`SELECT id FROM "Licencia" WHERE id = ${licenciaId} FOR UPDATE`;
        if (!locked.length) {
          throw new NotFoundException('Licencia no encontrada.');
        }

        const lic = await tx.licencia.findUnique({
          where: { id: licenciaId },
          include: { software: true },
        });
        if (!lic) throw new NotFoundException('Licencia no encontrada.');
        if (lic.centroId !== actor.id) {
          throw new ForbiddenException(LICENCIA_AJENA);
        }

        validarLicenciaAsignable(lic.software, lic, hoy);
        validarAsientoLibre(lic);
        validarDestino(lic.tipoAsiento, dto.tipoDestino, dto);

        let medicoId: string | null = null;
        let equipoId: string | null = null;
        let area: string | null = null;

        if (dto.tipoDestino === TipoDestinoLicencia.USUARIO) {
          const medico = await tx.medico.findUnique({
            where: { id: dto.medicoId },
          });
          validarMedicoDestino(medico, actor.id);
          medicoId = medico!.id;
          const dup = await tx.asignacionLicencia.findFirst({
            where: { licenciaId, medicoId, activa: true },
          });
          if (dup) {
            throw new ConflictException(
              `${medico!.nombre} ya tiene un asiento activo en ${lic.codigo}.`,
            );
          }
        } else if (dto.tipoDestino === TipoDestinoLicencia.EQUIPO) {
          const equipo = await tx.recurso.findUnique({
            where: { id: dto.equipoId },
          });
          validarEquipoDestino(equipo, actor.id);
          equipoId = equipo!.id;
          const dup = await tx.asignacionLicencia.findFirst({
            where: { licenciaId, equipoId, activa: true },
          });
          if (dup) {
            throw new ConflictException(
              `${equipo!.nombre} ya tiene un asiento activo en ${lic.codigo}.`,
            );
          }
        } else {
          area = dto.area!.trim();
          const dup = await tx.asignacionLicencia.findFirst({
            where: {
              licenciaId,
              area: { equals: area, mode: 'insensitive' },
              activa: true,
            },
          });
          if (dup) {
            throw new ConflictException(
              `El área "${area}" ya tiene un asiento activo en ${lic.codigo}.`,
            );
          }
        }

        const creada = await tx.asignacionLicencia.create({
          data: {
            licenciaId,
            centroId: actor.id,
            usuarioId: actor.id,
            tipoDestino: dto.tipoDestino,
            medicoId,
            equipoId,
            area,
            motivo: dto.motivo.trim(),
          },
          include: ASIG_INCLUDE,
        });
        await tx.licencia.update({
          where: { id: licenciaId },
          data: { asientosUsados: { increment: 1 } },
        });
        return creada;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.audit.record({
      action: AuditAction.LICENCIA_ASIGNADA,
      userId: actor.id,
      detail: `${actor.email} asignó ${asig.codigo} de ${asig.licencia.codigo}`,
      ip,
    });
    return asig;
  }

  async liberar(
    actor: AuthUser,
    asignacionId: string,
    dto: LiberarLicenciaDto,
    ip: string | null,
  ) {
    if (actor.role !== Role.CENTRO_MEDICO) {
      throw new ForbiddenException('Solo el centro puede liberar licencias.');
    }

    const liberada = await this.prisma.$transaction(async (tx) => {
      const asig = await tx.asignacionLicencia.findUnique({
        where: { id: asignacionId },
        include: ASIG_INCLUDE,
      });
      if (!asig) throw new NotFoundException('Asignación no encontrada.');
      if (asig.centroId !== actor.id) {
        throw new ForbiddenException(LICENCIA_AJENA);
      }
      validarLiberacion(asig);

      await tx.$queryRaw`SELECT id FROM "Licencia" WHERE id = ${asig.licenciaId} FOR UPDATE`;

      const updated = await tx.asignacionLicencia.update({
        where: { id: asignacionId },
        data: {
          activa: false,
          fechaLiberacion: new Date(),
          motivo: `${asig.motivo} | Liberación: ${dto.motivo.trim()}`,
        },
        include: ASIG_INCLUDE,
      });
      await tx.licencia.update({
        where: { id: asig.licenciaId },
        data: { asientosUsados: { decrement: 1 } },
      });
      return updated;
    });

    await this.audit.record({
      action: AuditAction.LICENCIA_LIBERADA,
      userId: actor.id,
      detail: `${actor.email} liberó ${liberada.codigo}`,
      ip,
    });
    return liberada;
  }

  // ─── helpers ───────────────────────────────────────────────────────

  licenciaPublica(
    l: Prisma.LicenciaGetPayload<{ include: typeof LICENCIA_INCLUDE }>,
    hoy = hoyRd(),
  ) {
    const estado = estadoVigencia(l, hoy);
    return {
      ...l,
      costo: Number(l.costo),
      fechaInicio: ymd(l.fechaInicio),
      fechaVencimiento: ymd(l.fechaVencimiento),
      asientosLibres: Math.max(0, l.asientosTotales - l.asientosUsados),
      estadoVigencia: estado,
      alertas: alertasLicencia(l, hoy),
    };
  }

  private async cargarSoftware(id: string) {
    const soft = await this.prisma.software.findUnique({
      where: { id },
      include: SOFTWARE_INCLUDE,
    });
    if (!soft) throw new NotFoundException('Software no encontrado.');
    return soft;
  }

  private async cargarLicencia(id: string) {
    const lic = await this.prisma.licencia.findUnique({
      where: { id },
      include: LICENCIA_INCLUDE,
    });
    if (!lic) throw new NotFoundException('Licencia no encontrada.');
    return lic;
  }

  private async assertSoftwareScope(
    actor: AuthUser,
    centroId: string,
    codigo: string,
    ip: string | null,
  ) {
    if (actor.role === Role.ADMIN) return;
    if (actor.role === Role.CENTRO_MEDICO && actor.id === centroId) return;
    await this.deny(actor, SOFTWARE_AJENO, codigo, ip);
  }

  private async assertLicenciaScope(
    actor: AuthUser,
    centroId: string,
    codigo: string,
    ip: string | null,
  ) {
    if (actor.role === Role.ADMIN) return;
    if (actor.role === Role.CENTRO_MEDICO && actor.id === centroId) return;
    await this.deny(actor, LICENCIA_AJENA, codigo, ip);
  }

  private async deny(
    actor: AuthUser,
    message: string,
    codigo: string,
    ip: string | null,
  ): Promise<never> {
    await this.audit.record({
      action: AuditAction.ACCESS_DENIED_403,
      userId: actor.id,
      detail: `${actor.email} → ${codigo}: ${message}`,
      ip,
    });
    throw new ForbiddenException(message);
  }
}
