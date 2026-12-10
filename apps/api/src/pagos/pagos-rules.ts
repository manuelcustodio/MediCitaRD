import { EstadoCita, EstadoPago } from '@prisma/client';

export const ESTADOS_CITA_PAGABLES: EstadoCita[] = [
  EstadoCita.PENDIENTE,
  EstadoCita.CONFIRMADA,
  EstadoCita.ATENDIDA,
];

export function puedePagarCita(estado: EstadoCita): boolean {
  return ESTADOS_CITA_PAGABLES.includes(estado);
}

/** Sandbox: tarjeta terminada en 0000 simula rechazo del gateway. */
export function simularResultadoGateway(tarjetaUltimos4?: string | null): {
  ok: boolean;
  motivoFallo?: string;
} {
  if (tarjetaUltimos4 === '0000') {
    return {
      ok: false,
      motivoFallo: 'Pago rechazado por el gateway simulado (tarjeta …0000).',
    };
  }
  return { ok: true };
}

export function etiquetaEstadoPago(estado: EstadoPago): string {
  switch (estado) {
    case EstadoPago.PENDIENTE:
      return 'Pendiente';
    case EstadoPago.COMPLETADO:
      return 'Pagada';
    case EstadoPago.FALLIDO:
      return 'Fallido';
    case EstadoPago.REEMBOLSADO:
      return 'Reembolsado';
    default:
      return estado;
  }
}
