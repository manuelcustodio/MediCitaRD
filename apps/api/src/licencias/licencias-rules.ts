/**
 * Reglas de negocio de software/licencias (N1–N10) como funciones puras.
 */
import { BadRequestException, ConflictException } from '@nestjs/common';
import {
  EstadoEquipo,
  TipoAsientoLicencia,
  TipoDestinoLicencia,
  TipoRecurso,
} from '@prisma/client';
import { formatoRd, instanteRd, partesRd } from '../common/rd-time';

export const DIAS_ALERTA_VENCIMIENTO = 30;

export type EstadoVigencia =
  | 'VIGENTE'
  | 'PROXIMA_A_VENCER'
  | 'VENCIDA'
  | 'INACTIVA'
  | 'SIN_ASIENTOS';

export const ESTADO_VIGENCIA_LABELS: Record<EstadoVigencia, string> = {
  VIGENTE: 'Vigente',
  PROXIMA_A_VENCER: 'Próxima a vencer',
  VENCIDA: 'Vencida',
  INACTIVA: 'Inactiva',
  SIN_ASIENTOS: 'Sin asientos',
};

export function hoyRd(ahora = new Date()): Date {
  return instanteRd(partesRd(ahora).fecha);
}

export function ymd(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

export function parseFecha(ymdStr: string, campo: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymdStr)) {
    throw new BadRequestException(`${campo} debe ser una fecha YYYY-MM-DD.`);
  }
  const d = new Date(`${ymdStr}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || ymd(d) !== ymdStr) {
    throw new BadRequestException(`${campo} no es una fecha válida.`);
  }
  return d;
}

/** N1: asientos totales enteros ≥ 1. */
export function validarAsientos(totales: number): void {
  if (!Number.isInteger(totales) || totales < 1) {
    throw new BadRequestException(
      'Los asientos totales deben ser un entero mayor o igual que 1.',
    );
  }
}

/** N2: vencimiento estrictamente posterior al inicio. */
export function validarVentanaLicencia(inicio: Date, vencimiento: Date): void {
  if (vencimiento.getTime() <= inicio.getTime()) {
    throw new BadRequestException(
      'La fecha de vencimiento debe ser posterior a la fecha de inicio.',
    );
  }
}

export function estadoVigencia(
  licencia: {
    activo: boolean;
    fechaVencimiento: Date;
    asientosTotales: number;
    asientosUsados: number;
  },
  hoy = hoyRd(),
): EstadoVigencia {
  if (!licencia.activo) return 'INACTIVA';
  if (ymd(licencia.fechaVencimiento) < ymd(hoy)) return 'VENCIDA';
  if (licencia.asientosUsados >= licencia.asientosTotales) return 'SIN_ASIENTOS';
  const limite = new Date(hoy);
  limite.setUTCDate(limite.getUTCDate() + DIAS_ALERTA_VENCIMIENTO);
  if (ymd(licencia.fechaVencimiento) <= ymd(limite)) return 'PROXIMA_A_VENCER';
  return 'VIGENTE';
}

/** N9: alertas de vigencia y capacidad. */
export function alertasLicencia(
  licencia: {
    activo: boolean;
    fechaVencimiento: Date;
    asientosTotales: number;
    asientosUsados: number;
  },
  hoy = hoyRd(),
): EstadoVigencia[] {
  const estado = estadoVigencia(licencia, hoy);
  const out: EstadoVigencia[] = [];
  if (estado === 'VENCIDA') out.push('VENCIDA');
  if (estado === 'PROXIMA_A_VENCER') out.push('PROXIMA_A_VENCER');
  if (estado === 'SIN_ASIENTOS') out.push('SIN_ASIENTOS');
  if (estado === 'INACTIVA') out.push('INACTIVA');
  return out;
}

/** N3: software y licencia operables para asignar. */
export function validarLicenciaAsignable(
  software: { nombre: string; activo: boolean },
  licencia: {
    codigo: string;
    activo: boolean;
    fechaVencimiento: Date;
    asientosTotales: number;
    asientosUsados: number;
  },
  hoy = hoyRd(),
): void {
  if (!software.activo) {
    throw new ConflictException(
      `${software.nombre} está inactivo y no admite nuevas asignaciones.`,
    );
  }
  if (!licencia.activo) {
    throw new ConflictException(
      `La licencia ${licencia.codigo} está inactiva y no admite asignaciones.`,
    );
  }
  if (ymd(licencia.fechaVencimiento) < ymd(hoy)) {
    throw new ConflictException(
      `La licencia ${licencia.codigo} venció el ${formatoRd(licencia.fechaVencimiento)}.`,
    );
  }
}

/** N4: asientos disponibles. */
export function validarAsientoLibre(licencia: {
  codigo: string;
  asientosTotales: number;
  asientosUsados: number;
}): void {
  if (licencia.asientosUsados >= licencia.asientosTotales) {
    throw new ConflictException(
      `No quedan asientos libres en ${licencia.codigo} (usados: ${licencia.asientosUsados}/${licencia.asientosTotales}).`,
    );
  }
}

/** N5: el destino debe ser compatible con el tipo de asiento. */
export function validarDestino(
  tipoAsiento: TipoAsientoLicencia,
  tipoDestino: TipoDestinoLicencia,
  destino: { medicoId?: string; equipoId?: string; area?: string },
): void {
  if (
    tipoAsiento !== TipoAsientoLicencia.CONCURRENTE &&
    tipoAsiento !== (tipoDestino as unknown as TipoAsientoLicencia)
  ) {
    throw new BadRequestException(
      `Esta licencia solo admite asignaciones de tipo ${tipoAsiento}.`,
    );
  }

  if (tipoDestino === TipoDestinoLicencia.USUARIO) {
    if (!destino.medicoId) {
      throw new BadRequestException(
        'Debes indicar el médico (usuario) al que asignas la licencia.',
      );
    }
    if (destino.equipoId || destino.area?.trim()) {
      throw new BadRequestException(
        'Una asignación a usuario no debe incluir equipo ni área.',
      );
    }
  } else if (tipoDestino === TipoDestinoLicencia.EQUIPO) {
    if (!destino.equipoId) {
      throw new BadRequestException(
        'Debes indicar el equipo al que asignas la licencia.',
      );
    }
    if (destino.medicoId || destino.area?.trim()) {
      throw new BadRequestException(
        'Una asignación a equipo no debe incluir médico ni área.',
      );
    }
  } else {
    const area = destino.area?.trim();
    if (!area) {
      throw new BadRequestException(
        'Debes indicar el área a la que asignas la licencia.',
      );
    }
    if (destino.medicoId || destino.equipoId) {
      throw new BadRequestException(
        'Una asignación a área no debe incluir médico ni equipo.',
      );
    }
  }
}

/** N6: médico activo del mismo centro. */
export function validarMedicoDestino(medico: {
  activo: boolean;
  centroId: string;
  nombre: string;
} | null, centroId: string): asserts medico is {
  activo: boolean;
  centroId: string;
  nombre: string;
} {
  if (!medico) {
    throw new BadRequestException('Médico no encontrado.');
  }
  if (medico.centroId !== centroId) {
    throw new BadRequestException(
      'Solo puedes asignar licencias a médicos de tu centro.',
    );
  }
  if (!medico.activo) {
    throw new BadRequestException(
      `${medico.nombre} está inactivo y no puede recibir licencias.`,
    );
  }
}

/** N6: equipo del mismo centro, tipo EQUIPO y no dado de baja. */
export function validarEquipoDestino(equipo: {
  tipo: TipoRecurso;
  centroId: string;
  estadoEquipo: EstadoEquipo | null;
  nombre: string;
} | null, centroId: string): asserts equipo is {
  tipo: TipoRecurso;
  centroId: string;
  estadoEquipo: EstadoEquipo | null;
  nombre: string;
} {
  if (!equipo) {
    throw new BadRequestException('Equipo no encontrado.');
  }
  if (equipo.centroId !== centroId || equipo.tipo !== TipoRecurso.EQUIPO) {
    throw new BadRequestException(
      'Solo puedes asignar licencias a equipos de tu centro.',
    );
  }
  if (equipo.estadoEquipo === EstadoEquipo.BAJA) {
    throw new BadRequestException(
      `${equipo.nombre} está dado de baja y no puede recibir licencias.`,
    );
  }
}

/** N8: solo se libera una asignación activa. */
export function validarLiberacion(asig: {
  codigo: string;
  activa: boolean;
}): void {
  if (!asig.activa) {
    throw new ConflictException(
      `La asignación ${asig.codigo} ya fue liberada.`,
    );
  }
}
