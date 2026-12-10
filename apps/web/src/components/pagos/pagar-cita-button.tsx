"use client";

import { CreditCard, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api-client";
import { formatDop } from "@/lib/citas";
import type { EstadoPagoCita, Pago } from "@/lib/pagos";

/** Botón de pago sandbox en el detalle de la cita (solo paciente). */
export function PagarCitaButton({ citaId }: { citaId: string }) {
  const [info, setInfo] = useState<EstadoPagoCita | null>(null);
  const [loading, setLoading] = useState(true);
  const [pagando, setPagando] = useState(false);

  function refrescar() {
    setLoading(true);
    api<EstadoPagoCita>(`/pagos/cita/${citaId}`)
      .then(setInfo)
      .catch(() => setInfo(null))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    refrescar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [citaId]);

  async function pagar() {
    setPagando(true);
    try {
      const pago = await api<Pago>("/pagos", {
        method: "POST",
        body: JSON.stringify({
          citaId,
          metodo: "TARJETA_SIMULADA",
          tarjetaUltimos4: "4242",
        }),
      });
      if (pago.estado === "COMPLETADO") {
        toast.success(`Pago ${pago.codigo} completado · ${formatDop(pago.monto)}`);
      } else {
        toast.error(pago.motivoFallo ?? "Pago fallido");
      }
      refrescar();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "No se pudo pagar.");
    } finally {
      setPagando(false);
    }
  }

  if (loading) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Consultando pago…
      </p>
    );
  }

  if (!info) return null;

  if (info.pago?.estado === "COMPLETADO") {
    return (
      <p className="rounded-xl bg-success/10 px-3 py-2 text-sm font-semibold text-success">
        Pagada · {info.pago.codigo} · {formatDop(info.pago.monto)}
      </p>
    );
  }

  if (!info.pagable) {
    return (
      <p className="text-sm text-muted-foreground">
        Esta cita no admite pago en su estado actual.
      </p>
    );
  }

  return (
    <Button
      onClick={pagar}
      disabled={pagando}
      className="h-11 w-full justify-start rounded-xl"
    >
      {pagando ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />}
      Pagar cita · {formatDop(info.costo)}
    </Button>
  );
}
