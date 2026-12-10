import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PagosPanel } from "@/components/pagos/pagos-panel";

export const metadata: Metadata = { title: "Pagos del centro" };

export default function PagosCentroPage() {
  return (
    <>
      <PageHeader
        title="Pagos"
        description="Pagos recibidos por las citas de tu centro (sandbox)."
      />
      <PagosPanel puedePagar={false} citaDetalleBase="/centro/agenda" />
    </>
  );
}
