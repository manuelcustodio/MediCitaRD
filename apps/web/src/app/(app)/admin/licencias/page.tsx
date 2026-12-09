import type { Metadata } from "next";
import { LicenciasPanel } from "@/components/licencias/licencias-panel";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Licencias" };

export default function AdminLicenciasPage() {
  return (
    <>
      <PageHeader
        title="Licencias (todos los centros)"
        description="Consulta software, vigencia, uso de asientos y reportes de licencias en solo lectura."
      />
      <LicenciasPanel modo="admin" />
    </>
  );
}
