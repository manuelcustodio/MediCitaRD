import {
  BarChart3,
  CalendarCheck,
  Cloud,
  CreditCard,
  FileText,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import Link from "next/link";
import { cookies } from "next/headers";
import { Logo, TAGLINE } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { ROLE_HOME } from "@/lib/roles";
import { AUTH_COOKIE, verifySession } from "@/lib/session";

const FEATURES = [
  {
    icon: Stethoscope,
    title: "Directorio de médicos",
    text: "Explora especialistas y precios sin crear cuenta.",
  },
  {
    icon: CalendarCheck,
    title: "Agenda en minutos",
    text: "Reserva según disponibilidad real del centro.",
  },
  {
    icon: BarChart3,
    title: "Métricas del negocio",
    text: "Centros y admin ven asistencia, cancelaciones e ingresos.",
  },
  {
    icon: FileText,
    title: "Comprobante de cita",
    text: "Comparte por WhatsApp o imprime / guarda en PDF.",
  },
  {
    icon: CreditCard,
    title: "Paga en línea",
    text: "Flujo de pago preparado para el paciente.",
  },
  {
    icon: ShieldCheck,
    title: "Acceso seguro por rol",
    text: "Paciente, centro y administrador ven solo lo suyo.",
  },
];

export default async function HomePage() {
  const session = await verifySession((await cookies()).get(AUTH_COOKIE)?.value);

  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-brand-soft/80 via-background to-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo size="sm" />
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="font-semibold text-brand">
            <Link href="/medicos">Ver médicos</Link>
          </Button>
          {session ? (
            <Button asChild size="sm">
              <Link href={ROLE_HOME[session.role]}>Ir a mi panel</Link>
            </Button>
          ) : (
            <Button asChild variant="ghost" size="sm" className="font-semibold text-brand">
              <Link href="/login">Iniciar sesión</Link>
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <section className="grid items-center gap-10 py-8 lg:grid-cols-2 lg:py-14">
          <div className="space-y-6 text-center lg:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-4 py-1.5 text-sm font-semibold text-brand">
                República Dominicana
              </p>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-brand-dark shadow-sm">
                <Cloud className="size-3.5 text-brand" /> En la nube · demo pública
              </p>
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-brand-dark sm:text-5xl">
              MediCita RD
            </h1>
            <p className="text-xl font-semibold text-brand sm:text-2xl">{TAGLINE}</p>
            <p className="mx-auto max-w-xl text-lg text-muted-foreground lg:mx-0">
              Plataforma para agendar citas y estudios, operar el centro médico, controlar inventario
              y licencias, y medir el negocio — accesible desde cualquier lugar.
            </p>
            {!session && (
              <div className="mx-auto flex max-w-md flex-col gap-3 sm:flex-row lg:mx-0 lg:max-w-none">
                <Button asChild size="lg" className="h-12 flex-1 rounded-xl text-base">
                  <Link href="/medicos">Explorar médicos</Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 flex-1 rounded-xl border-brand text-base text-brand hover:text-brand"
                >
                  <Link href="/registro">Crear cuenta</Link>
                </Button>
              </div>
            )}
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-brand/25 to-brand-soft blur-2xl" />
            <div className="rounded-3xl bg-white p-6 shadow-xl shadow-brand/10">
              <Logo showTagline />
              <div className="mt-6 space-y-3">
                {[
                  "Consulta general · Mañana 9:30 a. m.",
                  "Hemograma completo · Jueves",
                  "Cardiología · Panel de ingresos del centro",
                ].map((item, i) => (
                  <div key={item} className="flex items-center gap-3 rounded-2xl bg-background p-4">
                    <span className="grid size-10 place-items-center rounded-xl bg-brand text-white">
                      <CalendarCheck className="size-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-brand-dark">{item.split(" · ")[0]}</p>
                      <p className="text-xs text-muted-foreground">{item.split(" · ")[1]}</p>
                    </div>
                    {i === 0 && (
                      <span className="ml-auto rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success">
                        Pagada
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mb-10 rounded-3xl bg-brand px-6 py-8 text-white sm:px-10">
          <h2 className="text-2xl font-bold tracking-tight">Propuesta de valor</h2>
          <p className="mt-2 max-w-3xl text-white/90">
            Un solo producto para el paciente (agenda y seguimiento), el centro (agenda, inventario,
            licencias y métricas) y el administrador (usuarios, operaciones y auditoría), desplegado
            en la nube para demos y operación real sin instalar nada en la PC del usuario.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary" className="h-11 rounded-xl font-semibold">
              <Link href="/medicos">Ver directorio público</Link>
            </Button>
            {!session && (
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-11 rounded-xl border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/login">Entrar al panel</Link>
              </Button>
            )}
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl bg-white p-6 shadow-sm">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand">
                <Icon className="size-5" />
              </span>
              <h2 className="mt-4 font-semibold text-brand-dark">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t bg-white py-6 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} MediCita RD · {TAGLINE}
      </footer>
    </div>
  );
}
