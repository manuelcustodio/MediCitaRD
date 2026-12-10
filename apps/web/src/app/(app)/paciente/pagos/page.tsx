import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PagosPanel } from "@/components/pagos/pagos-panel";

export const metadata: Metadata = { title: "Pagos" };

export default function PagosPacientePage() {
  return (
    <>
      <PageHeader
        title="Pagos"
        description="Paga tus citas en el sandbox y consulta el historial de pagos."
      />
      <PagosPanel puedePagar citaDetalleBase="/paciente/citas" />
    </>
  );
}
