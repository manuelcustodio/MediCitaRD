-- Épica 4: Gestión de Negocios (software, licencias y asignaciones)

CREATE SEQUENCE "Software_codigo_seq";
CREATE SEQUENCE "Licencia_codigo_seq";
CREATE SEQUENCE "AsignacionLicencia_codigo_seq";

CREATE TYPE "CategoriaSoftware" AS ENUM ('CLINICO', 'ADMINISTRATIVO', 'IMAGEN', 'LABORATORIO', 'OTRO');
CREATE TYPE "TipoAsientoLicencia" AS ENUM ('USUARIO', 'EQUIPO', 'AREA', 'CONCURRENTE');
CREATE TYPE "TipoDestinoLicencia" AS ENUM ('USUARIO', 'EQUIPO', 'AREA');

CREATE TABLE "Software" (
    "id" TEXT NOT NULL,
    "centroId" TEXT NOT NULL,
    "codigo" VARCHAR(20) NOT NULL DEFAULT ('SOF-'::text || lpad((nextval('"Software_codigo_seq"'::regclass))::text, 4, '0'::text)),
    "nombre" VARCHAR(120) NOT NULL,
    "proveedor" VARCHAR(120) NOT NULL,
    "categoria" "CategoriaSoftware" NOT NULL,
    "descripcion" VARCHAR(500),
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Software_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Licencia" (
    "id" TEXT NOT NULL,
    "softwareId" TEXT NOT NULL,
    "centroId" TEXT NOT NULL,
    "codigo" VARCHAR(20) NOT NULL DEFAULT ('LIC-'::text || lpad((nextval('"Licencia_codigo_seq"'::regclass))::text, 4, '0'::text)),
    "clave" VARCHAR(120),
    "tipoAsiento" "TipoAsientoLicencia" NOT NULL,
    "asientosTotales" INTEGER NOT NULL,
    "asientosUsados" INTEGER NOT NULL DEFAULT 0,
    "fechaInicio" DATE NOT NULL,
    "fechaVencimiento" DATE NOT NULL,
    "costo" DECIMAL(12,2) NOT NULL,
    "notas" VARCHAR(500),
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Licencia_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Licencia_asientos_check" CHECK ("asientosTotales" >= 1 AND "asientosUsados" >= 0 AND "asientosUsados" <= "asientosTotales")
);

CREATE TABLE "AsignacionLicencia" (
    "id" TEXT NOT NULL,
    "codigo" VARCHAR(20) NOT NULL DEFAULT ('ASG-'::text || lpad((nextval('"AsignacionLicencia_codigo_seq"'::regclass))::text, 4, '0'::text)),
    "licenciaId" TEXT NOT NULL,
    "centroId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tipoDestino" "TipoDestinoLicencia" NOT NULL,
    "medicoId" TEXT,
    "equipoId" TEXT,
    "area" VARCHAR(120),
    "fechaAsignacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaLiberacion" TIMESTAMP(3),
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "motivo" VARCHAR(500) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AsignacionLicencia_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Software_codigo_key" ON "Software"("codigo");
CREATE UNIQUE INDEX "Software_centroId_nombre_key" ON "Software"("centroId", "nombre");
CREATE INDEX "Software_centroId_idx" ON "Software"("centroId");
CREATE INDEX "Software_categoria_idx" ON "Software"("categoria");

CREATE UNIQUE INDEX "Licencia_codigo_key" ON "Licencia"("codigo");
CREATE INDEX "Licencia_centroId_idx" ON "Licencia"("centroId");
CREATE INDEX "Licencia_softwareId_idx" ON "Licencia"("softwareId");
CREATE INDEX "Licencia_fechaVencimiento_idx" ON "Licencia"("fechaVencimiento");

CREATE UNIQUE INDEX "AsignacionLicencia_codigo_key" ON "AsignacionLicencia"("codigo");
CREATE INDEX "AsignacionLicencia_licenciaId_activa_idx" ON "AsignacionLicencia"("licenciaId", "activa");
CREATE INDEX "AsignacionLicencia_centroId_createdAt_idx" ON "AsignacionLicencia"("centroId", "createdAt");
CREATE INDEX "AsignacionLicencia_medicoId_idx" ON "AsignacionLicencia"("medicoId");
CREATE INDEX "AsignacionLicencia_equipoId_idx" ON "AsignacionLicencia"("equipoId");

ALTER TABLE "Software" ADD CONSTRAINT "Software_centroId_fkey" FOREIGN KEY ("centroId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Licencia" ADD CONSTRAINT "Licencia_softwareId_fkey" FOREIGN KEY ("softwareId") REFERENCES "Software"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Licencia" ADD CONSTRAINT "Licencia_centroId_fkey" FOREIGN KEY ("centroId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AsignacionLicencia" ADD CONSTRAINT "AsignacionLicencia_licenciaId_fkey" FOREIGN KEY ("licenciaId") REFERENCES "Licencia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AsignacionLicencia" ADD CONSTRAINT "AsignacionLicencia_centroId_fkey" FOREIGN KEY ("centroId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AsignacionLicencia" ADD CONSTRAINT "AsignacionLicencia_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AsignacionLicencia" ADD CONSTRAINT "AsignacionLicencia_medicoId_fkey" FOREIGN KEY ("medicoId") REFERENCES "Medico"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AsignacionLicencia" ADD CONSTRAINT "AsignacionLicencia_equipoId_fkey" FOREIGN KEY ("equipoId") REFERENCES "Recurso"("id") ON DELETE SET NULL ON UPDATE CASCADE;
