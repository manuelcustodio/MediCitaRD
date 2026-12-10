import { EstadoCita } from '@prisma/client';
import { puedePagarCita, simularResultadoGateway } from './pagos-rules';

describe('pagos-rules', () => {
  it('TU-58 solo citas activas/atendidas son pagables', () => {
    expect(puedePagarCita(EstadoCita.PENDIENTE)).toBe(true);
    expect(puedePagarCita(EstadoCita.CONFIRMADA)).toBe(true);
    expect(puedePagarCita(EstadoCita.ATENDIDA)).toBe(true);
    expect(puedePagarCita(EstadoCita.CANCELADA)).toBe(false);
    expect(puedePagarCita(EstadoCita.NO_ASISTIO)).toBe(false);
  });

  it('TU-59 sandbox rechaza tarjeta 0000 y acepta otras', () => {
    expect(simularResultadoGateway('0000').ok).toBe(false);
    expect(simularResultadoGateway('4242').ok).toBe(true);
    expect(simularResultadoGateway(undefined).ok).toBe(true);
  });
});
