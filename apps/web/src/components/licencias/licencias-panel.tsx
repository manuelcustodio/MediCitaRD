"use client";

import { Loader2, Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ErrorBox } from "@/components/citas/error-box";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, ApiError } from "@/lib/api-client";
import {
  ASIENTO_LABELS,
  CATEGORIA_LABELS,
  formatDop,
  type AsignacionItem,
  type CategoriaSoftware,
  type LicenciaItem,
  type Page,
  type ReporteLicencias,
  type SoftwareItem,
  type TipoAsiento,
  type TipoDestino,
  VIGENCIA_LABELS,
  type EstadoVigencia,
} from "@/lib/licencias";
import { cn } from "@/lib/utils";

type Tab = "software" | "licencias" | "asignaciones" | "reportes";

interface MedicoOpt {
  id: string;
  nombre: string;
}
interface EquipoOpt {
  id: string;
  codigo: string;
  nombre: string;
}

const VIGENCIA_CLASS: Record<EstadoVigencia, string> = {
  VIGENTE: "bg-emerald-100 text-emerald-800",
  PROXIMA_A_VENCER: "bg-amber-100 text-amber-900",
  VENCIDA: "bg-red-100 text-red-800",
  INACTIVA: "bg-slate-100 text-slate-700",
  SIN_ASIENTOS: "bg-violet-100 text-violet-800",
};

export function LicenciasPanel({ modo }: { modo: "centro" | "admin" }) {
  const soloLectura = modo === "admin";
  const [tab, setTab] = useState<Tab>("licencias");
  const [software, setSoftware] = useState<SoftwareItem[]>([]);
  const [licencias, setLicencias] = useState<LicenciaItem[]>([]);
  const [resumen, setResumen] = useState<Page<LicenciaItem>["resumen"]>();
  const [asignaciones, setAsignaciones] = useState<AsignacionItem[]>([]);
  const [reporte, setReporte] = useState<ReporteLicencias | null>(null);
  const [filtroEstado, setFiltroEstado] = useState<string>("todos");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dlgSoft, setDlgSoft] = useState(false);
  const [dlgLic, setDlgLic] = useState(false);
  const [dlgAsig, setDlgAsig] = useState<LicenciaItem | null>(null);
  const [medicos, setMedicos] = useState<MedicoOpt[]>([]);
  const [equipos, setEquipos] = useState<EquipoOpt[]>([]);
  const [saving, setSaving] = useState(false);

  const [softForm, setSoftForm] = useState({
    nombre: "",
    proveedor: "",
    categoria: "CLINICO" as CategoriaSoftware,
    descripcion: "",
  });
  const [licForm, setLicForm] = useState({
    softwareId: "",
    clave: "",
    tipoAsiento: "USUARIO" as TipoAsiento,
    asientosTotales: "1",
    fechaInicio: "",
    fechaVencimiento: "",
    costo: "0",
    notas: "",
  });
  const [asigForm, setAsigForm] = useState({
    tipoDestino: "USUARIO" as TipoDestino,
    medicoId: "",
    equipoId: "",
    area: "",
    motivo: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const estadoQ =
        filtroEstado === "todos" ? "" : `&estado=${encodeURIComponent(filtroEstado)}`;
      const [s, l, a, r] = await Promise.all([
        api<Page<SoftwareItem>>("/software?pageSize=100"),
        api<Page<LicenciaItem>>(`/licencias?pageSize=100${estadoQ}`),
        api<Page<AsignacionItem>>("/asignaciones-licencia?pageSize=100&estado=activa"),
        api<ReporteLicencias>("/reportes/licencias"),
      ]);
      setSoftware(s.items);
      setLicencias(l.items);
      setResumen(l.resumen);
      setAsignaciones(a.items);
      setReporte(r);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo cargar licencias.");
    } finally {
      setLoading(false);
    }
  }, [filtroEstado]);

  useEffect(() => {
    void load();
  }, [load]);

  const cards = useMemo(
    () => [
      { label: "Vigentes", value: resumen?.vigentes ?? reporte?.resumen.vigentes ?? 0 },
      {
        label: "Próximas a vencer",
        value: resumen?.proximas ?? reporte?.resumen.proximasAVencer ?? 0,
      },
      { label: "Vencidas", value: resumen?.vencidas ?? reporte?.resumen.vencidas ?? 0 },
      {
        label: "Sin asientos",
        value: resumen?.sinAsientos ?? reporte?.resumen.sinAsientos ?? 0,
      },
    ],
    [resumen, reporte],
  );

  async function crearSoftware() {
    setSaving(true);
    try {
      await api("/software", {
        method: "POST",
        body: JSON.stringify(softForm),
      });
      toast.success("Software registrado.");
      setDlgSoft(false);
      await load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Error al registrar.");
    } finally {
      setSaving(false);
    }
  }

  async function crearLicencia() {
    setSaving(true);
    try {
      await api("/licencias", {
        method: "POST",
        body: JSON.stringify({
          ...licForm,
          asientosTotales: Number(licForm.asientosTotales),
          costo: Number(licForm.costo),
        }),
      });
      toast.success("Licencia registrada.");
      setDlgLic(false);
      await load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Error al registrar.");
    } finally {
      setSaving(false);
    }
  }

  async function abrirAsignar(lic: LicenciaItem) {
    setDlgAsig(lic);
    setAsigForm({
      tipoDestino:
        lic.tipoAsiento === "CONCURRENTE" ? "USUARIO" : (lic.tipoAsiento as TipoDestino),
      medicoId: "",
      equipoId: "",
      area: "",
      motivo: "",
    });
    if (!soloLectura) {
      try {
        const [m, e] = await Promise.all([
          api<Page<MedicoOpt>>("/medicos?pageSize=100"),
          api<{ items: EquipoOpt[] } | EquipoOpt[]>("/recursos?tipo=EQUIPO&pageSize=100").catch(
            async () => {
              const r = await api<Page<EquipoOpt>>("/recursos?tipo=EQUIPO&pageSize=100");
              return r;
            },
          ),
        ]);
        setMedicos(m.items ?? []);
        const eqItems = Array.isArray(e) ? e : (e.items ?? []);
        setEquipos(eqItems);
      } catch {
        /* opcional */
      }
    }
  }

  async function asignar() {
    if (!dlgAsig) return;
    setSaving(true);
    try {
      await api(`/licencias/${dlgAsig.id}/asignar`, {
        method: "POST",
        body: JSON.stringify({
          tipoDestino: asigForm.tipoDestino,
          medicoId: asigForm.tipoDestino === "USUARIO" ? asigForm.medicoId : undefined,
          equipoId: asigForm.tipoDestino === "EQUIPO" ? asigForm.equipoId : undefined,
          area: asigForm.tipoDestino === "AREA" ? asigForm.area : undefined,
          motivo: asigForm.motivo,
        }),
      });
      toast.success("Licencia asignada.");
      setDlgAsig(null);
      await load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "No se pudo asignar.");
    } finally {
      setSaving(false);
    }
  }

  async function liberar(asig: AsignacionItem) {
    const motivo = window.prompt("Motivo de la liberación:");
    if (!motivo || motivo.trim().length < 3) return;
    try {
      await api(`/asignaciones-licencia/${asig.id}/liberar`, {
        method: "POST",
        body: JSON.stringify({ motivo: motivo.trim() }),
      });
      toast.success("Asignación liberada.");
      await load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "No se pudo liberar.");
    }
  }

  function descargarCsv() {
    window.location.href = "/api/reportes/licencias.csv";
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "software", label: "Software" },
    { id: "licencias", label: "Licencias" },
    { id: "asignaciones", label: "Asignaciones" },
    { id: "reportes", label: "Reportes" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="p-4">
            <p className="text-xs tracking-wide text-slate-500 uppercase">{c.label}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{c.value}</p>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <Button
            key={t.id}
            variant={tab === t.id ? "default" : "outline"}
            size="sm"
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </Button>
        ))}
        <div className="flex-1" />
        {!soloLectura && tab === "software" && (
          <Button size="sm" onClick={() => setDlgSoft(true)}>
            <Plus className="mr-1 size-4" /> Software
          </Button>
        )}
        {!soloLectura && tab === "licencias" && (
          <Button size="sm" onClick={() => setDlgLic(true)}>
            <Plus className="mr-1 size-4" /> Licencia
          </Button>
        )}
        {tab === "reportes" && (
          <Button size="sm" variant="outline" onClick={descargarCsv}>
            Descargar CSV
          </Button>
        )}
      </div>

      {tab === "licencias" && (
        <div className="flex items-center gap-2">
          <Label>Filtro vigencia</Label>
          <Select value={filtroEstado} onValueChange={setFiltroEstado}>
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas</SelectItem>
              <SelectItem value="vigente">Vigentes</SelectItem>
              <SelectItem value="proxima">Próximas a vencer</SelectItem>
              <SelectItem value="vencida">Vencidas</SelectItem>
              <SelectItem value="sin_asientos">Sin asientos</SelectItem>
              <SelectItem value="inactiva">Inactivas</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {error && <ErrorBox message={error} />}
      {loading ? (
        <div className="flex items-center gap-2 text-slate-500">
          <Loader2 className="size-4 animate-spin" /> Cargando…
        </div>
      ) : tab === "software" ? (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Proveedor</TableHead>
                <TableHead>Categoría</TableHead>
                <TableHead>Licencias</TableHead>
                <TableHead>Estado</TableHead>
                {modo === "admin" && <TableHead>Centro</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {software.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono text-xs">{s.codigo}</TableCell>
                  <TableCell>{s.nombre}</TableCell>
                  <TableCell>{s.proveedor}</TableCell>
                  <TableCell>{CATEGORIA_LABELS[s.categoria]}</TableCell>
                  <TableCell>{s.licenciasCount}</TableCell>
                  <TableCell>
                    <Badge variant={s.activo ? "default" : "secondary"}>
                      {s.activo ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  {modo === "admin" && <TableCell>{s.centro?.fullName}</TableCell>}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : tab === "licencias" ? (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Software</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Asientos</TableHead>
                <TableHead>Vence</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Costo</TableHead>
                {!soloLectura && <TableHead />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {licencias.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-mono text-xs">{l.codigo}</TableCell>
                  <TableCell>{l.software.nombre}</TableCell>
                  <TableCell>{ASIENTO_LABELS[l.tipoAsiento]}</TableCell>
                  <TableCell>
                    {l.asientosUsados}/{l.asientosTotales}
                  </TableCell>
                  <TableCell>{l.fechaVencimiento}</TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-medium",
                        VIGENCIA_CLASS[l.estadoVigencia],
                      )}
                    >
                      {VIGENCIA_LABELS[l.estadoVigencia]}
                    </span>
                  </TableCell>
                  <TableCell>{formatDop(l.costo)}</TableCell>
                  {!soloLectura && (
                    <TableCell>
                      <Button size="sm" variant="outline" onClick={() => void abrirAsignar(l)}>
                        Asignar
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : tab === "asignaciones" ? (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Licencia</TableHead>
                <TableHead>Software</TableHead>
                <TableHead>Destino</TableHead>
                <TableHead>Desde</TableHead>
                {!soloLectura && <TableHead />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {asignaciones.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-mono text-xs">{a.codigo}</TableCell>
                  <TableCell>{a.licencia.codigo}</TableCell>
                  <TableCell>{a.licencia.software.nombre}</TableCell>
                  <TableCell>
                    {a.tipoDestino === "USUARIO" && a.medico
                      ? `Médico: ${a.medico.nombre}`
                      : a.tipoDestino === "EQUIPO" && a.equipo
                        ? `Equipo: ${a.equipo.codigo} ${a.equipo.nombre}`
                        : `Área: ${a.area}`}
                  </TableCell>
                  <TableCell>{new Date(a.fechaAsignacion).toLocaleDateString("es-DO")}</TableCell>
                  {!soloLectura && (
                    <TableCell>
                      <Button size="sm" variant="outline" onClick={() => void liberar(a)}>
                        Liberar
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card className="p-4">
            <p className="text-sm text-slate-600">Valor total del portafolio</p>
            <p className="text-3xl font-semibold">
              {formatDop(reporte?.resumen.valorTotal ?? 0)}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Asientos {reporte?.resumen.asientosUsados ?? 0}/
              {reporte?.resumen.asientosTotales ?? 0}
            </p>
          </Card>
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Software</TableHead>
                  <TableHead>Licencias</TableHead>
                  <TableHead>Uso</TableHead>
                  <TableHead>Costo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(reporte?.porSoftware ?? []).map((r) => (
                  <TableRow key={r.softwareId}>
                    <TableCell>{r.nombre}</TableCell>
                    <TableCell>{r.licencias}</TableCell>
                    <TableCell>
                      {r.asientosUsados}/{r.asientosTotales}
                    </TableCell>
                    <TableCell>{formatDop(r.costo)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-4">
              <h3 className="mb-2 font-semibold">Próximas a vencer</h3>
              <ul className="space-y-1 text-sm">
                {(reporte?.proximasAVencer ?? []).map((l) => (
                  <li key={l.id}>
                    {l.codigo} · {l.software.nombre} · {l.fechaVencimiento}
                  </li>
                ))}
                {(reporte?.proximasAVencer ?? []).length === 0 && (
                  <li className="text-slate-500">Ninguna</li>
                )}
              </ul>
            </Card>
            <Card className="p-4">
              <h3 className="mb-2 font-semibold">Vencidas</h3>
              <ul className="space-y-1 text-sm">
                {(reporte?.vencidas ?? []).map((l) => (
                  <li key={l.id}>
                    {l.codigo} · {l.software.nombre} · {l.fechaVencimiento}
                  </li>
                ))}
                {(reporte?.vencidas ?? []).length === 0 && (
                  <li className="text-slate-500">Ninguna</li>
                )}
              </ul>
            </Card>
          </div>
        </div>
      )}

      <Dialog open={dlgSoft} onOpenChange={setDlgSoft}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar software</DialogTitle>
            <DialogDescription>Catálogo de productos con licencia del centro.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label>Nombre</Label>
              <Input
                value={softForm.nombre}
                onChange={(e) => setSoftForm({ ...softForm, nombre: e.target.value })}
              />
            </div>
            <div>
              <Label>Proveedor</Label>
              <Input
                value={softForm.proveedor}
                onChange={(e) => setSoftForm({ ...softForm, proveedor: e.target.value })}
              />
            </div>
            <div>
              <Label>Categoría</Label>
              <Select
                value={softForm.categoria}
                onValueChange={(v) =>
                  setSoftForm({ ...softForm, categoria: v as CategoriaSoftware })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORIA_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Descripción</Label>
              <Input
                value={softForm.descripcion}
                onChange={(e) => setSoftForm({ ...softForm, descripcion: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button disabled={saving} onClick={() => void crearSoftware()}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dlgLic} onOpenChange={setDlgLic}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Registrar licencia</DialogTitle>
            <DialogDescription>Define asientos y vigencia.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label>Software</Label>
              <Select
                value={licForm.softwareId}
                onValueChange={(v) => setLicForm({ ...licForm, softwareId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona" />
                </SelectTrigger>
                <SelectContent>
                  {software
                    .filter((s) => s.activo)
                    .map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.nombre}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Tipo de asiento</Label>
              <Select
                value={licForm.tipoAsiento}
                onValueChange={(v) => setLicForm({ ...licForm, tipoAsiento: v as TipoAsiento })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ASIENTO_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Asientos</Label>
                <Input
                  type="number"
                  min={1}
                  value={licForm.asientosTotales}
                  onChange={(e) => setLicForm({ ...licForm, asientosTotales: e.target.value })}
                />
              </div>
              <div>
                <Label>Costo (DOP)</Label>
                <Input
                  type="number"
                  min={0}
                  value={licForm.costo}
                  onChange={(e) => setLicForm({ ...licForm, costo: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Inicio</Label>
                <Input
                  type="date"
                  value={licForm.fechaInicio}
                  onChange={(e) => setLicForm({ ...licForm, fechaInicio: e.target.value })}
                />
              </div>
              <div>
                <Label>Vencimiento</Label>
                <Input
                  type="date"
                  value={licForm.fechaVencimiento}
                  onChange={(e) => setLicForm({ ...licForm, fechaVencimiento: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label>Clave / contrato</Label>
              <Input
                value={licForm.clave}
                onChange={(e) => setLicForm({ ...licForm, clave: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button disabled={saving} onClick={() => void crearLicencia()}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!dlgAsig} onOpenChange={(o) => !o && setDlgAsig(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Asignar {dlgAsig?.codigo}</DialogTitle>
            <DialogDescription>
              {dlgAsig?.software.nombre} · libres {dlgAsig?.asientosLibres}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label>Destino</Label>
              <Select
                value={asigForm.tipoDestino}
                onValueChange={(v) =>
                  setAsigForm({ ...asigForm, tipoDestino: v as TipoDestino })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USUARIO">Usuario (médico)</SelectItem>
                  <SelectItem value="EQUIPO">Equipo</SelectItem>
                  <SelectItem value="AREA">Área</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {asigForm.tipoDestino === "USUARIO" && (
              <div>
                <Label>Médico</Label>
                <Select
                  value={asigForm.medicoId}
                  onValueChange={(v) => setAsigForm({ ...asigForm, medicoId: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona" />
                  </SelectTrigger>
                  <SelectContent>
                    {medicos.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {asigForm.tipoDestino === "EQUIPO" && (
              <div>
                <Label>Equipo</Label>
                <Select
                  value={asigForm.equipoId}
                  onValueChange={(v) => setAsigForm({ ...asigForm, equipoId: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona" />
                  </SelectTrigger>
                  <SelectContent>
                    {equipos.map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.codigo} {e.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {asigForm.tipoDestino === "AREA" && (
              <div>
                <Label>Área</Label>
                <Input
                  value={asigForm.area}
                  onChange={(e) => setAsigForm({ ...asigForm, area: e.target.value })}
                  placeholder="Ej. Recepción"
                />
              </div>
            )}
            <div>
              <Label>Motivo</Label>
              <Input
                value={asigForm.motivo}
                onChange={(e) => setAsigForm({ ...asigForm, motivo: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button disabled={saving} onClick={() => void asignar()}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : "Confirmar asignación"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
