import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ComprobanteCita } from "@/components/citas/comprobante-cita";
import { Button } from "@/components/ui/button";
import { apiServer } from "@/lib/api-server";
import type { Cita } from "@/lib/citas";

export const metadata: Metadata = { title: "Comprobante de cita" };

export default async function ComprobanteCentroPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cita = await apiServer<Cita>(`/citas/${encodeURIComponent(id)}`);
  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground print:hidden">
        <Link href={`/centro/agenda/${id}`}>
          <ArrowLeft className="size-4" /> Volver a la cita
        </Link>
      </Button>
      <ComprobanteCita cita={cita} />
    </div>
  );
}
