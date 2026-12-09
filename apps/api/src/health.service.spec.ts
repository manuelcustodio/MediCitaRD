import { HealthService } from './health.service';

describe('HealthService', () => {
  it('TU-54 reporta ok cuando la BD responde', async () => {
    const prisma = {
      $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    };
    const service = new HealthService(prisma as never);
    const report = await service.check();
    expect(report.status).toBe('ok');
    expect(report.database).toBe('up');
    expect(report.servicio).toBe('MediCita RD API');
    expect(report.checkedAt).toEqual(expect.any(String));
  });

  it('TU-55 reporta degraded cuando la BD falla', async () => {
    const prisma = {
      $queryRaw: jest.fn().mockRejectedValue(new Error('connection refused')),
    };
    const service = new HealthService(prisma as never);
    const report = await service.check();
    expect(report.status).toBe('degraded');
    expect(report.database).toBe('down');
  });
});
