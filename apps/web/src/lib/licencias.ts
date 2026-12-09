export type CategoriaSoftware =
  | "CLINICO"
  | "ADMINISTRATIVO"
  | "IMAGEN"
  | "LABORATORIO"
  | "OTRO";

export type TipoAsiento = "USUARIO" | "EQUIPO" | "AREA" | "CONCURRENTE";
export type TipoDestino = "USUARIO" | "EQUIPO" | "AREA";
export type EstadoVigencia =
  | "VIGENTE"
  | "PROXIMA_A_VENCER"
  | "VENCIDA"
  | "INACTIVA"
  | "SIN_ASIENTOS";

export const CATEGORIA_LABELS: Record<CategoriaSoftware, string> = {
  CLINICO: "Clínico",
  ADMINISTRATIVO: "Administrativo",
  IMAGEN: "Imagen",
  LABORATORIO: "Laboratorio",
  OTRO: "Otro",
};

export const ASIENTO_LABELS: Record<TipoAsiento, string> = {
  USUARIO: "Usuario (médico)",
  EQUIPO: "Equipo",
  AREA: "Área",
  CONCURRENTE: "Concurrente",
};

export const VIGENCIA_LABELS: Record<EstadoVigencia, string> = {
  VIGENTE: "Vigente",
  PROXIMA_A_VENCER: "Próxima a vencer",
  VENCIDA: "Vencida",
  INACTIVA: "Inactiva",
  SIN_ASIENTOS: "Sin asientos",
};

export interface SoftwareItem {
  id: string;
  codigo: string;
  nombre: string;
  proveedor: string;
  categoria: CategoriaSoftware;
  descripcion: string | null;
  activo: boolean;
  licenciasCount: number;
  centro?: { id: string; fullName: string };
}

export interface LicenciaItem {
  id: string;
  codigo: string;
  clave: string | null;
  tipoAsiento: TipoAsiento;
  asientosTotales: number;
  asientosUsados: number;
  asientosLibres: number;
  fechaInicio: string;
  fechaVencimiento: string;
  costo: number;
  notas: string | null;
  activo: boolean;
  estadoVigencia: EstadoVigencia;
  alertas: EstadoVigencia[];
  software: {
    id: string;
    codigo: string;
    nombre: string;
    proveedor: string;
    categoria: CategoriaSoftware;
    activo: boolean;
  };
  centro?: { id: string; fullName: string };
}

export interface AsignacionItem {
  id: string;
  codigo: string;
  tipoDestino: TipoDestino;
  area: string | null;
  activa: boolean;
  motivo: string;
  fechaAsignacion: string;
  fechaLiberacion: string | null;
  medico: { id: string; nombre: string; especialidad: string } | null;
  equipo: { id: string; codigo: string; nombre: string; numeroSerie: string | null } | null;
  licencia: {
    id: string;
    codigo: string;
    tipoAsiento: TipoAsiento;
    software: { id: string; codigo: string; nombre: string };
  };
}

export interface Page<T> {
  total: number;
  page: number;
  pageSize: number;
  items: T[];
  resumen?: {
    vigentes: number;
    proximas: number;
    vencidas: number;
    sinAsientos: number;
  };
}

export interface ReporteLicencias {
  resumen: {
    totalLicencias: number;
    vigentes: number;
    proximasAVencer: number;
    vencidas: number;
    sinAsientos: number;
    inactivas: number;
    asientosTotales: number;
    asientosUsados: number;
    valorTotal: number;
  };
  porSoftware: {
    softwareId: string;
    nombre: string;
    licencias: number;
    asientosUsados: number;
    asientosTotales: number;
    costo: number;
  }[];
  proximasAVencer: LicenciaItem[];
  vencidas: LicenciaItem[];
  items: LicenciaItem[];
}

export function formatDop(n: number) {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    maximumFractionDigits: 0,
  }).format(n);
}
