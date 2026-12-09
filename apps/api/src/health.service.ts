import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

export type DatabaseStatus = 'up' | 'down';

export type HealthReport = {
  status: 'ok' | 'degraded';
  servicio: string;
  database: DatabaseStatus;
  checkedAt: string;
};

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthReport> {
    const database = await this.checkDatabase();
    return {
      status: database === 'up' ? 'ok' : 'degraded',
      servicio: 'MediCita RD API',
      database,
      checkedAt: new Date().toISOString(),
    };
  }

  async checkDatabase(): Promise<DatabaseStatus> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return 'up';
    } catch {
      return 'down';
    }
  }
}
