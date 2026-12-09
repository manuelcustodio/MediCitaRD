"use client";

import { Download, MessageCircle, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Logo, TAGLINE } from "@/components/brand/logo";
import {
  ESTADO_INFO,
  TIPO_LABELS,
  formatDop,
  formatFechaLarga,
  formatHora,
  type Cita,
} from "@/lib/citas";
import { mensajeComprobante, urlWhatsAppComprobante } from "@/lib/comprobante";
import { EstadoBadge } from "./estado-badge";

export function ComprobanteCita({ cita }: { cita: Cita }) {
  function imprimir() {
    window.print();
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(mensajeComprobante(cita));
    } catch {
      // ignore
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button onClick={imprimir} className="rounded-xl">
          <Printer className="size-4" /> Imprimir / PDF
        </Button>
        <Button asChild variant="outline" className="rounded-xl">
          <a href={urlWhatsAppComprobante(cita)} target="_blank" rel="noreferrer">
            <MessageCircle className="size-4" /> WhatsApp
          </a>
        </Button>
        <Button type="button" variant="outline" className="rounded-xl" onClick={copiar}>
          <Download className="size-4" /> Copiar texto
        </Button>
      </div>

      <Card className="gap-6 rounded-3xl border-none p-6 shadow-sm print:shadow-none sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b pb-4">
          <Logo showTagline size="sm" />
          <EstadoBadge estado={cita.estado} />
        </div>
        <div>
          <p className="font-mono text-sm text-muted-foreground">{cita.codigo}</p>
          <h1 className="mt-1 text-2xl font-bold text-brand-dark">
            Comprobante de {TIPO_LABELS[cita.tipo].toLowerCase()}
          </h1>
          <p className="mt-1 text-muted-foreground first-letter:uppercase">
            {formatFechaLarga(cita.fechaHora)} · {formatHora(cita.fechaHora)}
          </p>
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <Item label="Paciente" value={cita.paciente.fullName} sub={cita.paciente.email} />
          <Item
            label="Médico"
            value={cita.medico.nombre}
            sub={cita.medico.especialidad}
          />
          <Item label="Centro" value={cita.centro.fullName} />
          <Item label="Costo" value={formatDop(cita.costo)} />
          <Item label="Estado" value={ESTADO_INFO[cita.estado].label} />
          <Item label="Duración" value={`${cita.medico.duracionMin} min`} />
        </dl>
        <div className="rounded-2xl bg-background p-4">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Motivo
          </p>
          <p className="mt-1 text-brand-dark">{cita.motivo}</p>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {TAGLINE} · Conserva este comprobante para tu cita.
        </p>
      </Card>
    </div>
  );
}

function Item({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 font-medium text-brand-dark">{value}</dd>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}
