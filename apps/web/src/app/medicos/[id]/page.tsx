import { Building2, Clock, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDop, type Medico } from "@/lib/citas";

export const metadata: Metadata = { title: "Perfil del médico" };

async function fetchMedico(id: string): Promise<Medico | null> {
  const base = process.env.API_INTERNAL_URL ?? "http://localhost:4000";
  try {
    const res = await fetch(`${base}/api/publico/medicos/${encodeURIComponent(id)}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return (await res.json()) as Medico;
  } catch {
    return null;
  }
}

export default async function MedicoPublicoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const medico = await fetchMedico(id);
  if (!medico) notFound();

  const nextAgendar = `/paciente/buscar-medico/${medico.id}`;
  const loginHref = `/login?next=${encodeURIComponent(nextAgendar)}`;
  const registroHref = `/registro?next=${encodeURIComponent(nextAgendar)}`;

  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" className="inline-flex">
          <Logo size="sm" />
        </Link>
        <Button asChild variant="ghost" size="sm">
          <Link href="/medicos">Volver al directorio</Link>
        </Button>
      </header>
      <main className="mx-auto max-w-3xl space-y-6 px-4 pb-16 sm:px-6">
        <Card className="gap-5 rounded-3xl border-none p-6 shadow-sm sm:p-8">
          <div>
            <p className="text-sm font-semibold text-brand">{medico.especialidad}</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-brand-dark">
              {medico.nombre}
            </h1>
          </div>
          <ul className="space-y-3 text-muted-foreground">
            <li className="flex items-center gap-2">
              <Building2 className="size-4 text-brand" /> {medico.centro.fullName}
            </li>
            <li className="flex items-center gap-2">
              <Clock className="size-4 text-brand" />{" "}
              <span className="first-letter:uppercase">{medico.horarioTexto}</span>
            </li>
            <li className="flex items-center gap-2">
              <Wallet className="size-4 text-brand" /> Consulta {formatDop(medico.precioConsulta)} ·{" "}
              {medico.duracionMin} min
            </li>
          </ul>
          <div className="flex flex-col gap-3 border-t pt-5 sm:flex-row">
            <Button asChild size="lg" className="h-12 flex-1 rounded-xl">
              <Link href={loginHref}>Ya tengo cuenta — Agendar</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 flex-1 rounded-xl border-brand text-brand">
              <Link href={registroHref}>Crear cuenta y agendar</Link>
            </Button>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            Tras iniciar sesión te llevamos a elegir fecha y hora con este médico.
          </p>
        </Card>
      </main>
    </div>
  );
}
