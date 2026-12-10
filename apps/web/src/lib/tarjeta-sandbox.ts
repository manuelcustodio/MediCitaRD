/** Tarjeta sandbox del paciente (solo en el navegador; no hay vault real). */

const KEY = "medicita.tarjeta.sandbox";

export type TarjetaSandbox = {
  titular: string;
  ultimos4: string;
  vencimiento: string; // MM/AA
  marca: "Visa" | "Mastercard" | "Amex" | "Tarjeta";
};

export function leerTarjetaSandbox(): TarjetaSandbox | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const t = JSON.parse(raw) as TarjetaSandbox;
    if (!t?.ultimos4 || t.ultimos4.length !== 4) return null;
    return t;
  } catch {
    return null;
  }
}

export function guardarTarjetaSandbox(t: TarjetaSandbox) {
  localStorage.setItem(KEY, JSON.stringify(t));
}

export function borrarTarjetaSandbox() {
  localStorage.removeItem(KEY);
}

export function detectarMarca(numero: string): TarjetaSandbox["marca"] {
  const n = numero.replace(/\D/g, "");
  if (n.startsWith("4")) return "Visa";
  if (/^5[1-5]/.test(n) || /^2[2-7]/.test(n)) return "Mastercard";
  if (n.startsWith("34") || n.startsWith("37")) return "Amex";
  return "Tarjeta";
}

/** Datos bancarios demo para transferencia simulada. */
export const TRANSFERENCIA_DEMO = {
  banco: "BanReservas (demo)",
  beneficiario: "MediCita RD Sandbox",
  cuenta: "0123456789",
  tipo: "Cuenta corriente DOP",
} as const;
