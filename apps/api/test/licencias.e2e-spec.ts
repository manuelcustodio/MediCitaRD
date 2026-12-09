import { Role } from '@prisma/client';
import TestAgent from 'supertest/lib/agent';
import { AuditAction } from '../src/audit/audit-actions';
import { createMedico } from './citas-helpers';
import {
  createTestApp,
  createUser,
  loginAs,
  resetDatabase,
  TestContext,
} from './helpers';

describe('Licencias: gestión de negocios (e2e)', () => {
  let ctx: TestContext;
  let admin: TestAgent;
  let paciente: TestAgent;
  let centro: TestAgent;
  let centro2: TestAgent;
  let ids: Record<'admin' | 'paciente' | 'centro' | 'centro2', string>;
  let medicoId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
    const u = await Promise.all([
      createUser(ctx.prisma, { email: 'admin@medicita.test', role: Role.ADMIN }),
      createUser(ctx.prisma, {
        email: 'paciente@medicita.test',
        role: Role.PACIENTE,
      }),
      createUser(ctx.prisma, {
        email: 'centro@medicita.test',
        role: Role.CENTRO_MEDICO,
        fullName: 'Centro Uno',
      }),
      createUser(ctx.prisma, {
        email: 'centro2@medicita.test',
        role: Role.CENTRO_MEDICO,
        fullName: 'Centro Dos',
      }),
    ]);
    ids = {
      admin: u[0].id,
      paciente: u[1].id,
      centro: u[2].id,
      centro2: u[3].id,
    };
    const medico = await createMedico(ctx.prisma, ids.centro);
    medicoId = medico.id;
    [admin, paciente, centro, centro2] = await Promise.all([
      loginAs(ctx.app, 'admin@medicita.test'),
      loginAs(ctx.app, 'paciente@medicita.test'),
      loginAs(ctx.app, 'centro@medicita.test'),
      loginAs(ctx.app, 'centro2@medicita.test'),
    ]);
    await ctx.prisma.auditLog.deleteMany();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const nuevoSoftware = async (agent: TestAgent, o: Record<string, unknown> = {}) =>
    (
      await agent
        .post('/api/software')
        .send({
          nombre: 'HIS Clínico',
          proveedor: 'SaludSoft',
          categoria: 'CLINICO',
          ...o,
        })
        .expect(201)
    ).body;

  const nuevaLicencia = async (
    agent: TestAgent,
    softwareId: string,
    o: Record<string, unknown> = {},
  ) =>
    (
      await agent
        .post('/api/licencias')
        .send({
          softwareId,
          tipoAsiento: 'USUARIO',
          asientosTotales: 2,
          fechaInicio: '2026-01-01',
          fechaVencimiento: '2027-01-01',
          costo: 10000,
          ...o,
        })
        .expect(201)
    ).body;

  it('TC-L01 registra software y licencia; paciente 403; admin lee', async () => {
    const soft = await nuevoSoftware(centro);
    expect(soft.codigo).toMatch(/^SOF-/);
    const lic = await nuevaLicencia(centro, soft.id);
    expect(lic.codigo).toMatch(/^LIC-/);
    expect(lic.estadoVigencia).toBe('VIGENTE');

    await paciente.get('/api/software').expect(403);
    const adminList = await admin.get('/api/licencias').expect(200);
    expect(adminList.body.total).toBeGreaterThanOrEqual(1);

    const logs = await ctx.prisma.auditLog.findMany();
    expect(logs.map((l) => l.action)).toEqual(
      expect.arrayContaining([
        AuditAction.SOFTWARE_CREADO,
        AuditAction.LICENCIA_CREADA,
      ]),
    );
  });

  it('TC-L02 asigna a médico, libera asiento y reporta próximas a vencer', async () => {
    const soft = await nuevoSoftware(centro);
    const lic = await nuevaLicencia(centro, soft.id, {
      fechaVencimiento: '2026-12-05',
      asientosTotales: 1,
    });

    const asig = (
      await centro
        .post(`/api/licencias/${lic.id}/asignar`)
        .send({
          tipoDestino: 'USUARIO',
          medicoId,
          motivo: 'Acceso HIS para consulta.',
        })
        .expect(201)
    ).body;
    expect(asig.codigo).toMatch(/^ASG-/);

    await centro
      .post(`/api/licencias/${lic.id}/asignar`)
      .send({
        tipoDestino: 'USUARIO',
        medicoId,
        motivo: 'Segundo intento',
      })
      .expect(409);

    await centro
      .post(`/api/asignaciones-licencia/${asig.id}/liberar`)
      .send({ motivo: 'Rotación de personal' })
      .expect(201);

    const reporte = await centro.get('/api/reportes/licencias').expect(200);
    expect(reporte.body.resumen.totalLicencias).toBe(1);
    expect(reporte.body.proximasAVencer.length).toBe(1);

    await centro2.get(`/api/licencias/${lic.id}`).expect(403);
  });

  it('TC-L03 rechaza licencia con fechas inválidas y software ajeno', async () => {
    const soft = await nuevoSoftware(centro);
    await centro
      .post('/api/licencias')
      .send({
        softwareId: soft.id,
        tipoAsiento: 'AREA',
        asientosTotales: 2,
        fechaInicio: '2026-06-01',
        fechaVencimiento: '2026-05-01',
        costo: 1,
      })
      .expect(400);

    await centro2
      .post('/api/licencias')
      .send({
        softwareId: soft.id,
        tipoAsiento: 'AREA',
        asientosTotales: 2,
        fechaInicio: '2026-01-01',
        fechaVencimiento: '2027-01-01',
        costo: 1,
      })
      .expect(403);
  });
});
