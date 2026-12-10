"use client";

import { CreditCard, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ErrorBox } from "@/components/citas/error-box";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api, ApiError } from "@/lib/api-client";
import { formatDop, formatFechaHora, type Page } from "@/lib/citas";
import {
  ESTADO_PAGO_INFO,
  METODO_PAGO_LABELS,
  type EstadoPago,
  type MetodoPago,
  type Pago,
} from "@/lib/pagos";
import { cn } from "@/lib/utils";

const ALL = "todos";

export function PagosPanel({
  puedePagar,
  citaDetalleBase,
}: {
  puedePagar: boolean;
  /** Prefijo para enlace a la cita, p.ej. /paciente/citas */
  citaDetalleBase: string;
}) {
  const [estado, setEstado] = useState<string>(ALL);
  const [items, setItems] = useState<Pago[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const req = useRef(0);

  const [citaId, setCitaId] = useState("");
  const [metodo, setMetodo] = useState<MetodoPago>("TARJETA_SIMULADA");
  const [ultimos4, setUltimos4] = useState("4242");
  const [pagando, setPagando] = useState(false);

  function cargar() {
    const id = ++req.current;
    setLoading(true);
    setError(null);
    const q = new URLSearchParams({ pageSize: "50" });
    if (estado !== ALL) q.set("estado", estado);
    api<Page<Pago>>(`/pagos?${q}`)
      .then((r) => id === req.current && setItems(r.items))
      .catch(
        (e) =>
          id === req.current &&
          setError(e instanceof ApiError ? e.message : "No se pudieron cargar los pagos."),
      )
      .finally(() => id === req.current && setLoading(false));
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  async function pagar(e: React.FormEvent) {
    e.preventDefault();
    if (!citaId.trim()) {
      toast.error("Indica el ID de la cita (UUID) o págalo desde el detalle.");
      return;
    }
    setPagando(true);
    try {
      const pago = await api<Pago>("/pagos", {
        method: "POST",
        body: JSON.stringify({
          citaId: citaId.trim(),
          metodo,
          tarjetaUltimos4: metodo === "TARJETA_SIMULADA" ? ultimos4 : undefined,
        }),
      });
      if (pago.estado === "COMPLETADO") toast.success(`Pago ${pago.codigo} completado.`);
      else toast.error(pago.motivoFallo ?? "Pago fallido.");
      setCitaId("");
      cargar();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "No se pudo procesar el pago.");
    } finally {
      setPagando(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="rounded-2xl border-none bg-brand-soft/60 p-4 text-sm text-brand-dark shadow-sm">
        <p className="font-semibold">Sandbox de pagos (Épica 6)</p>
        <p className="mt-1 text-muted-foreground">
          No hay cobro real. Tarjeta terminada en <span className="font-mono">0000</span> simula
          rechazo; cualquier otra (p. ej. <span className="font-mono">4242</span>) completa el pago.
        </p>
      </Card>

      {puedePagar && (
        <Card className="gap-4 rounded-2xl border-none p-5 shadow-sm">
          <h2 className="font-semibold text-brand-dark">Pagar una cita</h2>
          <form onSubmit={pagar} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="cita-id">ID de la cita (UUID)</Label>
              <Input
                id="cita-id"
                value={citaId}
                onChange={(e) => setCitaId(e.target.value)}
                placeholder="Mejor: usa «Pagar cita» desde el detalle"
                className="h-11 rounded-xl font-mono text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Método</Label>
              <Select value={metodo} onValueChange={(v) => setMetodo(v as MetodoPago)}>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TARJETA_SIMULADA">Tarjeta (sandbox)</SelectItem>
                  <SelectItem value="TRANSFERENCIA_SIMULADA">Transferencia (sandbox)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {metodo === "TARJETA_SIMULADA" && (
              <div className="space-y-1.5">
                <Label htmlFor="ultimos4">Últimos 4 dígitos</Label>
                <Input
                  id="ultimos4"
                  value={ultimos4}
                  onChange={(e) => setUltimos4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  maxLength={4}
                  className="h-11 rounded-xl font-mono"
                />
              </div>
            )}
            <div className="sm:col-span-2">
              <Button type="submit" disabled={pagando} className="h-11 rounded-xl">
                {pagando ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />}
                Simular pago
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label>Estado</Label>
          <Select value={estado} onValueChange={setEstado}>
            <SelectTrigger className="h-10 w-48 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos</SelectItem>
              {(Object.keys(ESTADO_PAGO_INFO) as EstadoPago[]).map((e) => (
                <SelectItem key={e} value={e}>
                  {ESTADO_PAGO_INFO[e].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && <ErrorBox message={error} />}

      {loading && !items ? (
        <p className="flex items-center justify-center gap-2 p-10 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Cargando pagos…
        </p>
      ) : items && items.length === 0 ? (
        <Card className="rounded-2xl border-none p-10 text-center text-muted-foreground shadow-sm">
          No hay pagos en este filtro.
        </Card>
      ) : (
        <div className="space-y-3">
          {items?.map((p) => (
            <Card key={p.id} className="gap-3 rounded-2xl border-none p-4 shadow-sm sm:flex sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm text-muted-foreground">{p.codigo}</span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                      ESTADO_PAGO_INFO[p.estado].badge,
                    )}
                  >
                    {ESTADO_PAGO_INFO[p.estado].label}
                  </span>
                </div>
                <p className="font-semibold text-brand-dark">
                  {p.cita.codigo} · {p.cita.medico.nombre}
                </p>
                <p className="text-sm text-muted-foreground">
                  {formatFechaHora(p.cita.fechaHora)} · {METODO_PAGO_LABELS[p.metodo]}
                  {p.tarjetaUltimos4 ? ` · •••• ${p.tarjetaUltimos4}` : ""}
                </p>
                {p.motivoFallo && (
                  <p className="text-sm text-destructive">{p.motivoFallo}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <p className="text-lg font-bold text-brand-dark">{formatDop(p.monto)}</p>
                <Button asChild variant="outline" size="sm" className="rounded-xl">
                  <Link href={`${citaDetalleBase}/${p.citaId}`}>Ver cita</Link>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
