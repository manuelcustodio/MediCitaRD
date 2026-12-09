import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { ReporteView } from "@/components/reportes/reporte-view";

export const metadata: Metadata = { title: "Métricas globales" };

export default function ReportesAdminPage() {
  return (
    <>
      <PageHeader
        title="Panel de métricas"
        description="Visión global del negocio: citas, asistencia, cancelaciones, pendientes e ingresos DOP."
      />
      <ReporteView admin basePath="/admin/reportes" />
    </>
  );
}
