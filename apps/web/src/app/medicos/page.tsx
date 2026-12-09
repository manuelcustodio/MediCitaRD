import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { DirectorioMedicos } from "./directorio-medicos";

export const metadata: Metadata = {
  title: "Médicos disponibles",
  description: "Directorio público de médicos y centros en MediCita RD.",
};

export default function MedicosPublicosPage() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" className="inline-flex">
          <Logo size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="font-semibold text-brand">
            <Link href="/login">Iniciar sesión</Link>
          </Button>
          <Button asChild size="sm" className="rounded-xl">
            <Link href="/registro">Crear cuenta</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 pb-16 sm:px-6">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-brand">Directorio público</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-brand-dark sm:text-4xl">
            Encuentra tu médico
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Explora especialistas y centros sin iniciar sesión. Para agendar, crea una cuenta o
            entra: te llevamos directo al horario del médico.
          </p>
        </div>
        <DirectorioMedicos />
      </main>
    </div>
  );
}
