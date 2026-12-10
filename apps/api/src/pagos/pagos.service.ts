import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EstadoPago, MetodoPago, Prisma, Role } from '@prisma/client';
import { AuditAction } from '../audit/audit-actions';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { CrearPagoDto, ListPagosQueryDto } from './dto/pagos.dto';
import { puedePagarCita, simularResultadoGateway } from './pagos-rules';

const PAGO_INCLUDE = {
  cita: {
    select: {
      id: true,
      codigo: true,
      fechaHora: true,
      tipo: true,
      estado: true,
      costo: true,
      motivo: true,
      medico: { select: { nombre: true, especialidad: true } },
    },
  },
  paciente: { select: { id: true, fullName: true, email: true } },
  centro: { select: { id: true, fullName: true } },
} satisfies Prisma.PagoInclude;

@Injectable()
export class PagosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private serializar(p: Prisma.PagoGetPayload<{ include: typeof PAGO_INCLUDE }>) {
    return {
      ...p,
      monto: Number(p.monto),
      cita: { ...p.cita, costo: Number(p.cita.costo) },
    };
  }

  async list(actor: AuthUser, query: ListPagosQueryDto) {
    const where: Prisma.PagoWhereInput = {};
    if (actor.role === Role.PACIENTE) where.pacienteId = actor.id;
    else if (actor.role === Role.CENTRO_MEDICO) where.centroId = actor.id;
    if (query.estado) where.estado = query.estado;
    if (query.citaId) where.citaId = query.citaId;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.pago.findMany({
        where,
        include: PAGO_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.pago.count({ where }),
    ]);
    return {
      items: items.map((p) => this.serializar(p)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async get(actor: AuthUser, id: string) {
    const pago = await this.prisma.pago.findUnique({
      where: { id },
      include: PAGO_INCLUDE,
    });
    if (!pago) throw new NotFoundException('Pago no encontrado.');
    this.assertPuedeVer(actor, pago);
    return this.serializar(pago);
  }

  async estadoCita(actor: AuthUser, citaId: string) {
    const cita = await this.prisma.cita.findUnique({
      where: { id: citaId },
      select: {
        id: true,
        codigo: true,
        pacienteId: true,
        centroId: true,
        estado: true,
        costo: true,
      },
    });
    if (!cita) throw new NotFoundException('Cita no encontrada.');
    if (actor.role === Role.PACIENTE && cita.pacienteId !== actor.id) {
      throw new ForbiddenException('No puedes ver el pago de esta cita.');
    }
    if (actor.role === Role.CENTRO_MEDICO && cita.centroId !== actor.id) {
      throw new ForbiddenException('No puedes ver el pago de esta cita.');
    }
    const pagado = await this.prisma.pago.findFirst({
      where: { citaId, estado: EstadoPago.COMPLETADO },
      include: PAGO_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return {
      citaId: cita.id,
      codigoCita: cita.codigo,
      costo: Number(cita.costo),
      estadoCita: cita.estado,
      pagable: puedePagarCita(cita.estado) && !pagado,
      pago: pagado ? this.serializar(pagado) : null,
    };
  }

  async crear(actor: AuthUser, dto: CrearPagoDto, ip: string | null) {
    if (actor.role !== Role.PACIENTE) {
      throw new ForbiddenException('Solo el paciente puede pagar una cita.');
    }

    const cita = await this.prisma.cita.findUnique({
      where: { id: dto.citaId },
      include: {
        medico: { select: { nombre: true, especialidad: true } },
        centro: { select: { id: true, fullName: true } },
      },
    });
    if (!cita) throw new NotFoundException('Cita no encontrada.');
    if (cita.pacienteId !== actor.id) {
      throw new ForbiddenException('Solo puedes pagar tus propias citas.');
    }
    if (!puedePagarCita(cita.estado)) {
      throw new BadRequestException(
        'Esta cita no admite pago en su estado actual.',
      );
    }

    const yaPagada = await this.prisma.pago.findFirst({
      where: { citaId: cita.id, estado: EstadoPago.COMPLETADO },
    });
    if (yaPagada) {
      throw new ConflictException('Esta cita ya tiene un pago completado.');
    }

    if (
      dto.metodo === MetodoPago.TARJETA_SIMULADA &&
      !dto.tarjetaUltimos4
    ) {
      throw new BadRequestException(
        'Indica los últimos 4 dígitos de la tarjeta simulada.',
      );
    }

    const sim = simularResultadoGateway(dto.tarjetaUltimos4);
    const referencia = `SIM-${Date.now().toString(36).toUpperCase()}`;
    const ahora = new Date();

    const pago = await this.prisma.pago.create({
      data: {
        citaId: cita.id,
        pacienteId: actor.id,
        centroId: cita.centroId,
        monto: cita.costo,
        metodo: dto.metodo,
        tarjetaUltimos4: dto.tarjetaUltimos4 ?? null,
        estado: sim.ok ? EstadoPago.COMPLETADO : EstadoPago.FALLIDO,
        referenciaGateway: referencia,
        motivoFallo: sim.motivoFallo ?? null,
        pagadoEn: sim.ok ? ahora : null,
      },
      include: PAGO_INCLUDE,
    });

    await this.audit.record({
      action: sim.ok ? AuditAction.PAGO_COMPLETADO : AuditAction.PAGO_FALLIDO,
      userId: actor.id,
      detail: sim.ok
        ? `${actor.email} pagó ${pago.codigo} de ${cita.codigo} (RD$${Number(cita.costo).toFixed(2)})`
        : `${actor.email} falló el pago de ${cita.codigo}: ${sim.motivoFallo}`,
      ip,
    });

    return this.serializar(pago);
  }

  private assertPuedeVer(
    actor: AuthUser,
    pago: { pacienteId: string; centroId: string },
  ) {
    if (actor.role === Role.ADMIN) return;
    if (actor.role === Role.PACIENTE && pago.pacienteId === actor.id) return;
    if (actor.role === Role.CENTRO_MEDICO && pago.centroId === actor.id) return;
    throw new ForbiddenException('No tienes acceso a este pago.');
  }
}
