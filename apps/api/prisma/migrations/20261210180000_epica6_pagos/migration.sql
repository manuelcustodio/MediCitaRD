-- Épica 6: Pagos en línea (sandbox)

CREATE SEQUENCE "Pago_codigo_seq";

CREATE TYPE "EstadoPago" AS ENUM ('PENDIENTE', 'COMPLETADO', 'FALLIDO', 'REEMBOLSADO');
CREATE TYPE "MetodoPago" AS ENUM ('TARJETA_SIMULADA', 'TRANSFERENCIA_SIMULADA');

CREATE TABLE "Pago" (
    "id" TEXT NOT NULL,
    "codigo" VARCHAR(20) NOT NULL DEFAULT ('PAG-'::text || lpad((nextval('"Pago_codigo_seq"'::regclass))::text, 4, '0'::text)),
    "citaId" TEXT NOT NULL,
    "pacienteId" TEXT NOT NULL,
    "centroId" TEXT NOT NULL,
    "monto" DECIMAL(10,2) NOT NULL,
    "estado" "EstadoPago" NOT NULL DEFAULT 'PENDIENTE',
    "metodo" "MetodoPago" NOT NULL,
    "tarjetaUltimos4" VARCHAR(4),
    "referenciaGateway" VARCHAR(80),
    "motivoFallo" VARCHAR(500),
    "pagadoEn" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pago_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Pago_codigo_key" ON "Pago"("codigo");
CREATE INDEX "Pago_pacienteId_createdAt_idx" ON "Pago"("pacienteId", "createdAt");
CREATE INDEX "Pago_centroId_createdAt_idx" ON "Pago"("centroId", "createdAt");
CREATE INDEX "Pago_citaId_idx" ON "Pago"("citaId");
CREATE INDEX "Pago_estado_idx" ON "Pago"("estado");

ALTER TABLE "Pago" ADD CONSTRAINT "Pago_citaId_fkey" FOREIGN KEY ("citaId") REFERENCES "Cita"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Pago" ADD CONSTRAINT "Pago_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Pago" ADD CONSTRAINT "Pago_centroId_fkey" FOREIGN KEY ("centroId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
