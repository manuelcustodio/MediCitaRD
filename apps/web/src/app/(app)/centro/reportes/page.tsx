import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { ReporteView } from "@/components/reportes/reporte-view";

export const metadata: Metadata = { title: "Métricas del centro" };

export default function ReportesCentroPage() {
  return (
    <>
      <PageHeader
        title="Panel de métricas"
        description="Visión del negocio: citas, asistencia, cancelaciones, pendientes e ingresos DOP."
      />
      <ReporteView admin={false} basePath="/centro/reportes" />
    </>
  );
}
