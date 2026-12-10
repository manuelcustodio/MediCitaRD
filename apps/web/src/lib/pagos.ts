import type { TipoCita } from "@/lib/citas";

export type EstadoPago = "PENDIENTE" | "COMPLETADO" | "FALLIDO" | "REEMBOLSADO";
export type MetodoPago = "TARJETA_SIMULADA" | "TRANSFERENCIA_SIMULADA";

export const ESTADO_PAGO_INFO: Record<
  EstadoPago,
  { label: string; badge: string }
> = {
  PENDIENTE: { label: "Pendiente", badge: "bg-warning/20 text-[#8a5d00]" },
  COMPLETADO: { label: "Pagada", badge: "bg-success/15 text-success" },
  FALLIDO: { label: "Fallido", badge: "bg-destructive/10 text-destructive" },
  REEMBOLSADO: { label: "Reembolsado", badge: "bg-slate-200 text-slate-700" },
};

export const METODO_PAGO_LABELS: Record<MetodoPago, string> = {
  TARJETA_SIMULADA: "Tarjeta (sandbox)",
  TRANSFERENCIA_SIMULADA: "Transferencia (sandbox)",
};

export interface Pago {
  id: string;
  codigo: string;
  citaId: string;
  pacienteId: string;
  centroId: string;
  monto: number;
  estado: EstadoPago;
  metodo: MetodoPago;
  tarjetaUltimos4: string | null;
  referenciaGateway: string | null;
  motivoFallo: string | null;
  pagadoEn: string | null;
  createdAt: string;
  cita: {
    id: string;
    codigo: string;
    fechaHora: string;
    tipo: TipoCita;
    estado: string;
    costo: number;
    motivo: string;
    medico: { nombre: string; especialidad: string };
  };
  paciente: { id: string; fullName: string; email: string };
  centro: { id: string; fullName: string };
}

export interface EstadoPagoCita {
  citaId: string;
  codigoCita: string;
  costo: number;
  estadoCita: string;
  pagable: boolean;
  pago: Pago | null;
}
