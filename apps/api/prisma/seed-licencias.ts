/**
 * Seed Épica 4: software, licencias y asignaciones de los centros demo.
 * Idempotente: borra y vuelve a crear el catálogo de demo de cada centro.
 */
import {
  CategoriaSoftware,
  PrismaClient,
  TipoAsientoLicencia,
  TipoDestinoLicencia,
  TipoRecurso,
  User,
  Medico,
} from '@prisma/client';

type Centro = Pick<User, 'id' | 'email'>;

export async function seedLicencias(
  prisma: PrismaClient,
  centros: { centro: Centro; centro2: Centro },
  medicos: Record<string, Medico>,
) {
  const { centro, centro2 } = centros;

  await prisma.asignacionLicencia.deleteMany({
    where: { centroId: { in: [centro.id, centro2.id] } },
  });
  await prisma.licencia.deleteMany({
    where: { centroId: { in: [centro.id, centro2.id] } },
  });
  await prisma.software.deleteMany({
    where: { centroId: { in: [centro.id, centro2.id] } },
  });

  const hoy = new Date();
  const ymd = (d: Date) => d.toISOString().slice(0, 10);
  const addDays = (n: number) => {
    const d = new Date(
      Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate()),
    );
    d.setUTCDate(d.getUTCDate() + n);
    return d;
  };

  const softPacs = await prisma.software.create({
    data: {
      centroId: centro.id,
      nombre: 'Visor PACS Esperanza',
      proveedor: 'MedTech RD',
      categoria: CategoriaSoftware.IMAGEN,
      descripcion: 'Visualización de estudios de imagenología.',
    },
  });
  const softHis = await prisma.software.create({
    data: {
      centroId: centro.id,
      nombre: 'HIS Clínico Esperanza',
      proveedor: 'SaludSoft',
      categoria: CategoriaSoftware.CLINICO,
      descripcion: 'Historia clínica electrónica del centro.',
    },
  });
  const softOffice = await prisma.software.create({
    data: {
      centroId: centro.id,
      nombre: 'Suite Oficina Médica',
      proveedor: 'OfficeCaribe',
      categoria: CategoriaSoftware.ADMINISTRATIVO,
    },
  });
  const softLab = await prisma.software.create({
    data: {
      centroId: centro2.id,
      nombre: 'LIS Laboratorio SD',
      proveedor: 'LabCode',
      categoria: CategoriaSoftware.LABORATORIO,
    },
  });

  const licPacs = await prisma.licencia.create({
    data: {
      softwareId: softPacs.id,
      centroId: centro.id,
      clave: 'PACS-ESP-2026',
      tipoAsiento: TipoAsientoLicencia.EQUIPO,
      asientosTotales: 3,
      fechaInicio: addDays(-120),
      fechaVencimiento: addDays(20),
      costo: 45000,
      notas: 'Próxima a vencer — renovar con MedTech.',
    },
  });
  const licHis = await prisma.licencia.create({
    data: {
      softwareId: softHis.id,
      centroId: centro.id,
      clave: 'HIS-ESP-USR',
      tipoAsiento: TipoAsientoLicencia.USUARIO,
      asientosTotales: 5,
      fechaInicio: addDays(-200),
      fechaVencimiento: addDays(180),
      costo: 120000,
    },
  });
  const licOffice = await prisma.licencia.create({
    data: {
      softwareId: softOffice.id,
      centroId: centro.id,
      clave: 'OFF-AREA-01',
      tipoAsiento: TipoAsientoLicencia.AREA,
      asientosTotales: 4,
      fechaInicio: addDays(-400),
      fechaVencimiento: addDays(-10),
      costo: 18000,
      notas: 'Vencida — demo de alerta.',
    },
  });
  const licConcurrente = await prisma.licencia.create({
    data: {
      softwareId: softHis.id,
      centroId: centro.id,
      clave: 'HIS-CONC',
      tipoAsiento: TipoAsientoLicencia.CONCURRENTE,
      asientosTotales: 2,
      fechaInicio: addDays(-30),
      fechaVencimiento: addDays(90),
      costo: 35000,
    },
  });
  const licLab = await prisma.licencia.create({
    data: {
      softwareId: softLab.id,
      centroId: centro2.id,
      clave: 'LIS-SD-1',
      tipoAsiento: TipoAsientoLicencia.USUARIO,
      asientosTotales: 3,
      fechaInicio: addDays(-60),
      fechaVencimiento: addDays(25),
      costo: 28000,
    },
  });

  const equipo = await prisma.recurso.findFirst({
    where: {
      centroId: centro.id,
      tipo: TipoRecurso.EQUIPO,
      activo: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  const mg = medicos.MG;
  const card = medicos.CARD;

  if (mg) {
    await prisma.asignacionLicencia.create({
      data: {
        licenciaId: licHis.id,
        centroId: centro.id,
        usuarioId: centro.id,
        tipoDestino: TipoDestinoLicencia.USUARIO,
        medicoId: mg.id,
        motivo: 'Asignación inicial HIS — consulta general.',
      },
    });
    await prisma.licencia.update({
      where: { id: licHis.id },
      data: { asientosUsados: { increment: 1 } },
    });
  }
  if (card) {
    await prisma.asignacionLicencia.create({
      data: {
        licenciaId: licHis.id,
        centroId: centro.id,
        usuarioId: centro.id,
        tipoDestino: TipoDestinoLicencia.USUARIO,
        medicoId: card.id,
        motivo: 'Asignación inicial HIS — cardiología.',
      },
    });
    await prisma.licencia.update({
      where: { id: licHis.id },
      data: { asientosUsados: { increment: 1 } },
    });
  }
  if (equipo) {
    await prisma.asignacionLicencia.create({
      data: {
        licenciaId: licPacs.id,
        centroId: centro.id,
        usuarioId: centro.id,
        tipoDestino: TipoDestinoLicencia.EQUIPO,
        equipoId: equipo.id,
        motivo: 'Estación de diagnóstico con Visor PACS.',
      },
    });
    await prisma.licencia.update({
      where: { id: licPacs.id },
      data: { asientosUsados: { increment: 1 } },
    });
  }
  await prisma.asignacionLicencia.create({
    data: {
      licenciaId: licConcurrente.id,
      centroId: centro.id,
      usuarioId: centro.id,
      tipoDestino: TipoDestinoLicencia.AREA,
      area: 'Recepción',
      motivo: 'Acceso concurrente para mostrador.',
    },
  });
  await prisma.licencia.update({
    where: { id: licConcurrente.id },
    data: { asientosUsados: { increment: 1 } },
  });

  console.log(
    `  ✔ LICENCIAS   ${softPacs.codigo}/${licPacs.codigo} (próxima), ${licHis.codigo} (usuarios), ${licOffice.codigo} (vencida), ${licLab.codigo} (centro 2)`,
  );
  console.log(
    `  ✔ ASIGNACIONES demo vigentes al ${ymd(hoy)} (HIS, PACS, área Recepción)`,
  );
}
