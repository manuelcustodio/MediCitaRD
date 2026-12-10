"use client";

import { Building2, CreditCard, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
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
import {
  formatDop,
  formatFechaHora,
  type Cita,
  type Page,
} from "@/lib/citas";
import {
  ESTADO_PAGO_INFO,
  METODO_PAGO_LABELS,
  type EstadoPago,
  type MetodoPago,
  type Pago,
} from "@/lib/pagos";
import {
  TRANSFERENCIA_DEMO,
  borrarTarjetaSandbox,
  detectarMarca,
  guardarTarjetaSandbox,
  leerTarjetaSandbox,
  type TarjetaSandbox,
} from "@/lib/tarjeta-sandbox";
import { cn } from "@/lib/utils";

const ALL = "todos";
const NONE = "__none__";
const ESTADOS_PAGABLES = "PENDIENTE,CONFIRMADA,ATENDIDA";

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

  const [citasPagables, setCitasPagables] = useState<Cita[]>([]);
  const [cargandoCitas, setCargandoCitas] = useState(false);
  const [citaId, setCitaId] = useState(NONE);
  const [metodo, setMetodo] = useState<MetodoPago>("TARJETA_SIMULADA");
  const [pagando, setPagando] = useState(false);

  const [tarjeta, setTarjeta] = useState<TarjetaSandbox | null>(null);
  const [editandoTarjeta, setEditandoTarjeta] = useState(false);
  const [numero, setNumero] = useState("");
  const [titular, setTitular] = useState("");
  const [vencimiento, setVencimiento] = useState("");

  const citaSel = useMemo(
    () => citasPagables.find((c) => c.id === citaId) ?? null,
    [citasPagables, citaId],
  );

  function cargarPagos() {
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

  function cargarCitasPagables() {
    if (!puedePagar) return;
    setCargandoCitas(true);
    Promise.all([
      api<Page<Cita>>(
        `/citas?pageSize=50&orden=asc&estado=${encodeURIComponent(ESTADOS_PAGABLES)}`,
      ),
      api<Page<Pago>>("/pagos?pageSize=100&estado=COMPLETADO"),
    ])
      .then(([citasRes, pagosRes]) => {
        const pagadas = new Set(pagosRes.items.map((p) => p.citaId));
        const libres = citasRes.items.filter((c) => !pagadas.has(c.id));
        setCitasPagables(libres);
        setCitaId((prev) =>
          prev !== NONE && libres.some((c) => c.id === prev) ? prev : NONE,
        );
      })
      .catch(() => setCitasPagables([]))
      .finally(() => setCargandoCitas(false));
  }

  useEffect(() => {
    setTarjeta(leerTarjetaSandbox());
  }, []);

  useEffect(() => {
    cargarPagos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  useEffect(() => {
    cargarCitasPagables();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puedePagar]);

  function registrarTarjeta(e: React.FormEvent) {
    e.preventDefault();
    const digits = numero.replace(/\D/g, "");
    if (digits.length < 13 || digits.length > 19) {
      toast.error("Ingresa un número de tarjeta válido (sandbox).");
      return;
    }
    if (!titular.trim()) {
      toast.error("Indica el nombre del titular.");
      return;
    }
    if (!/^\d{2}\/\d{2}$/.test(vencimiento)) {
      toast.error("Vencimiento en formato MM/AA.");
      return;
    }
    const t: TarjetaSandbox = {
      titular: titular.trim(),
      ultimos4: digits.slice(-4),
      vencimiento,
      marca: detectarMarca(digits),
    };
    guardarTarjetaSandbox(t);
    setTarjeta(t);
    setEditandoTarjeta(false);
    setNumero("");
    setTitular("");
    setVencimiento("");
    toast.success(`Tarjeta ${t.marca} •••• ${t.ultimos4} registrada (sandbox).`);
  }

  function quitarTarjeta() {
    borrarTarjetaSandbox();
    setTarjeta(null);
    setEditandoTarjeta(true);
    toast.message("Tarjeta eliminada de este navegador.");
  }

  async function pagar(e: React.FormEvent) {
    e.preventDefault();
    if (citaId === NONE || !citaSel) {
      toast.error("Elige una cita pendiente de pago.");
      return;
    }
    if (metodo === "TARJETA_SIMULADA" && !tarjeta) {
      toast.error("Registra una tarjeta antes de pagar.");
      return;
    }
    setPagando(true);
    try {
      const pago = await api<Pago>("/pagos", {
        method: "POST",
        body: JSON.stringify({
          citaId,
          metodo,
          tarjetaUltimos4:
            metodo === "TARJETA_SIMULADA" ? tarjeta!.ultimos4 : undefined,
        }),
      });
      if (pago.estado === "COMPLETADO") {
        toast.success(`Pago ${pago.codigo} completado · ${formatDop(pago.monto)}`);
      } else {
        toast.error(pago.motivoFallo ?? "Pago fallido.");
      }
      setCitaId(NONE);
      cargarPagos();
      cargarCitasPagables();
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
          rechazo; cualquier otra completa el pago. La tarjeta se guarda solo en este navegador.
        </p>
      </Card>

      {puedePagar && (
        <>
          <Card className="gap-4 rounded-2xl border-none p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-brand-dark">Mi tarjeta</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Registra un medio de pago para cobrar citas (sandbox).
                </p>
              </div>
              <CreditCard className="size-5 shrink-0 text-brand" />
            </div>

            {tarjeta && !editandoTarjeta ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-brand-soft/50 px-4 py-3">
                <div>
                  <p className="font-semibold text-brand-dark">
                    {tarjeta.marca} · •••• {tarjeta.ultimos4}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {tarjeta.titular} · vence {tarjeta.vencimiento}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-xl"
                    onClick={() => setEditandoTarjeta(true)}
                  >
                    Cambiar
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-xl text-destructive"
                    onClick={quitarTarjeta}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={registrarTarjeta} className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="num-tarjeta">Número de tarjeta</Label>
                  <Input
                    id="num-tarjeta"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    value={numero}
                    onChange={(e) =>
                      setNumero(e.target.value.replace(/\D/g, "").slice(0, 19))
                    }
                    placeholder="4242424242424242"
                    className="h-11 rounded-xl font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="titular">Titular</Label>
                  <Input
                    id="titular"
                    value={titular}
                    onChange={(e) => setTitular(e.target.value)}
                    placeholder="Como aparece en la tarjeta"
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="vence">Vencimiento (MM/AA)</Label>
                  <Input
                    id="vence"
                    value={vencimiento}
                    onChange={(e) => {
                      let v = e.target.value.replace(/[^\d]/g, "").slice(0, 4);
                      if (v.length > 2) v = `${v.slice(0, 2)}/${v.slice(2)}`;
                      setVencimiento(v);
                    }}
                    placeholder="12/28"
                    className="h-11 rounded-xl font-mono"
                  />
                </div>
                <div className="flex flex-wrap gap-2 sm:col-span-2">
                  <Button type="submit" className="h-11 rounded-xl">
                    Guardar tarjeta
                  </Button>
                  {tarjeta && (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 rounded-xl"
                      onClick={() => setEditandoTarjeta(false)}
                    >
                      Cancelar
                    </Button>
                  )}
                </div>
              </form>
            )}
          </Card>

          <Card className="gap-4 rounded-2xl border-none p-5 shadow-sm">
            <h2 className="font-semibold text-brand-dark">Pagar una cita</h2>
            <form onSubmit={pagar} className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Cita a pagar</Label>
                <Select
                  value={citaId}
                  onValueChange={setCitaId}
                  disabled={cargandoCitas || citasPagables.length === 0}
                >
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue
                      placeholder={
                        cargandoCitas
                          ? "Cargando citas…"
                          : citasPagables.length === 0
                            ? "No hay citas pendientes de pago"
                            : "Elige una cita"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE} disabled>
                      Elige una cita
                    </SelectItem>
                    {citasPagables.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.codigo} · {c.medico.nombre} · {formatFechaHora(c.fechaHora)} ·{" "}
                        {formatDop(c.costo)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label>Método de pago</Label>
                <Select
                  value={metodo}
                  onValueChange={(v) => setMetodo(v as MetodoPago)}
                >
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TARJETA_SIMULADA">Tarjeta registrada</SelectItem>
                    <SelectItem value="TRANSFERENCIA_SIMULADA">
                      Transferencia bancaria
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {metodo === "TARJETA_SIMULADA" && (
                <div className="sm:col-span-2 rounded-xl border border-border/60 bg-muted/30 px-4 py-3 text-sm">
                  {tarjeta ? (
                    <p>
                      Se cobrará a <strong>{tarjeta.marca} •••• {tarjeta.ultimos4}</strong>
                      {citaSel ? ` · ${formatDop(citaSel.costo)}` : ""}.
                    </p>
                  ) : (
                    <p className="text-muted-foreground">
                      Registra una tarjeta arriba para continuar.
                    </p>
                  )}
                </div>
              )}

              {metodo === "TRANSFERENCIA_SIMULADA" && (
                <div className="sm:col-span-2 space-y-2 rounded-xl border border-border/60 bg-muted/30 px-4 py-3 text-sm">
                  <div className="flex items-center gap-2 font-semibold text-brand-dark">
                    <Building2 className="size-4" />
                    Datos para transferir (demo)
                  </div>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>
                      Banco: <span className="font-medium text-foreground">{TRANSFERENCIA_DEMO.banco}</span>
                    </li>
                    <li>
                      Beneficiario:{" "}
                      <span className="font-medium text-foreground">
                        {TRANSFERENCIA_DEMO.beneficiario}
                      </span>
                    </li>
                    <li>
                      Cuenta:{" "}
                      <span className="font-mono font-medium text-foreground">
                        {TRANSFERENCIA_DEMO.cuenta}
                      </span>{" "}
                      ({TRANSFERENCIA_DEMO.tipo})
                    </li>
                    <li>
                      Monto:{" "}
                      <span className="font-medium text-foreground">
                        {citaSel ? formatDop(citaSel.costo) : "— (elige una cita)"}
                      </span>
                    </li>
                    <li>
                      Concepto:{" "}
                      <span className="font-mono font-medium text-foreground">
                        {citaSel?.codigo ?? "CIT-####"}
                      </span>
                    </li>
                  </ul>
                  <p className="text-xs text-muted-foreground">
                    En sandbox no validamos el depósito: al confirmar se marca el pago como
                    completado.
                  </p>
                </div>
              )}

              <div className="sm:col-span-2">
                <Button
                  type="submit"
                  disabled={
                    pagando ||
                    citaId === NONE ||
                    (metodo === "TARJETA_SIMULADA" && !tarjeta)
                  }
                  className="h-11 rounded-xl"
                >
                  {pagando ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : metodo === "TARJETA_SIMULADA" ? (
                    <CreditCard className="size-4" />
                  ) : (
                    <Building2 className="size-4" />
                  )}
                  {metodo === "TARJETA_SIMULADA" ? "Pagar con tarjeta" : "Confirmar transferencia"}
                </Button>
              </div>
            </form>
          </Card>
        </>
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
            <Card
              key={p.id}
              className="gap-3 rounded-2xl border-none p-4 shadow-sm sm:flex sm:items-center sm:justify-between"
            >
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
