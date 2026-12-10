import { EstadoCita, EstadoPago, MetodoPago, PrismaClient, User } from '@prisma/client';

/** Semilla Épica 6: pagos completados para citas atendidas de demo. */
export async function seedPagos(
  prisma: PrismaClient,
  centros: { centro: User; centro2: User },
) {
  await prisma.pago.deleteMany({
    where: { centroId: { in: [centros.centro.id, centros.centro2.id] } },
  });

  const citas = await prisma.cita.findMany({
    where: {
      centroId: { in: [centros.centro.id, centros.centro2.id] },
      estado: EstadoCita.ATENDIDA,
    },
    orderBy: { fechaHora: 'asc' },
    take: 6,
  });

  let n = 0;
  for (const cita of citas) {
    await prisma.pago.create({
      data: {
        citaId: cita.id,
        pacienteId: cita.pacienteId,
        centroId: cita.centroId,
        monto: cita.costo,
        metodo: MetodoPago.TARJETA_SIMULADA,
        tarjetaUltimos4: '4242',
        estado: EstadoPago.COMPLETADO,
        referenciaGateway: `SIM-SEED-${++n}`,
        pagadoEn: cita.fechaHora,
      },
    });
  }

  console.log(`  ✔ PAGOS       ${citas.length} pagos simulados (citas atendidas)`);
}
