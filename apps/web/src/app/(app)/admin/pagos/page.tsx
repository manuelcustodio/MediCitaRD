import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PagosPanel } from "@/components/pagos/pagos-panel";

export const metadata: Metadata = { title: "Pagos globales" };

export default function PagosAdminPage() {
  return (
    <>
      <PageHeader
        title="Pagos"
        description="Consulta global de pagos simulados de la plataforma."
      />
      <PagosPanel puedePagar={false} citaDetalleBase="/admin/operaciones" />
    </>
  );
}
