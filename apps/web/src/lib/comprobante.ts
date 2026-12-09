import {
  ESTADO_INFO,
  TIPO_LABELS,
  formatDop,
  formatFechaLarga,
  formatHora,
  type Cita,
} from "@/lib/citas";

/** Texto listo para WhatsApp / portapapeles. */
export function mensajeComprobante(cita: Cita): string {
  const lineas = [
    `MediCita RD — Comprobante ${cita.codigo}`,
    `${TIPO_LABELS[cita.tipo]} con ${cita.medico.nombre}`,
    `Especialidad: ${cita.medico.especialidad}`,
    `Centro: ${cita.centro.fullName}`,
    `Paciente: ${cita.paciente.fullName}`,
    `Fecha: ${formatFechaLarga(cita.fechaHora)} · ${formatHora(cita.fechaHora)}`,
    `Estado: ${ESTADO_INFO[cita.estado].label}`,
    `Costo: ${formatDop(cita.costo)}`,
    `Motivo: ${cita.motivo}`,
  ];
  return lineas.join("\n");
}

export function urlWhatsAppComprobante(cita: Cita): string {
  return `https://wa.me/?text=${encodeURIComponent(mensajeComprobante(cita))}`;
}
