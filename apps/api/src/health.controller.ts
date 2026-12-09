import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Public } from './auth/decorators';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  /**
   * Liveness + estado de la BD. Siempre responde si el proceso está vivo
   * (Render usa este path). Si la BD cae, status=degraded sin tumbar el servicio.
   */
  @Public()
  @Get()
  check() {
    return this.health.check();
  }

  /**
   * Readiness: 200 solo si la BD responde. Útil para demostrar disponibilidad.
   */
  @Public()
  @Get('ready')
  async ready() {
    const report = await this.health.check();
    if (report.database !== 'up') {
      throw new ServiceUnavailableException(report);
    }
    return report;
  }
}
