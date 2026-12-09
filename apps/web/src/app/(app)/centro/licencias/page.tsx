import type { Metadata } from "next";
import { LicenciasPanel } from "@/components/licencias/licencias-panel";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Licencias" };

export default function CentroLicenciasPage() {
  return (
    <>
      <PageHeader
        title="Licencias de software"
        description="Registra software y licencias, asígnalas a médicos, equipos o áreas, y controla su vigencia."
      />
      <LicenciasPanel modo="centro" />
    </>
  );
}
