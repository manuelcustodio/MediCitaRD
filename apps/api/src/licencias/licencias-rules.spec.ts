import {
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import {
  EstadoEquipo,
  TipoAsientoLicencia,
  TipoDestinoLicencia,
  TipoRecurso,
} from '@prisma/client';
import {
  alertasLicencia,
  estadoVigencia,
  validarAsientoLibre,
  validarAsientos,
  validarDestino,
  validarEquipoDestino,
  validarLiberacion,
  validarLicenciaAsignable,
  validarMedicoDestino,
  validarVentanaLicencia,
} from './licencias-rules';

describe('licencias-rules (N1–N10)', () => {
  const hoy = new Date('2026-11-19T12:00:00.000Z');

  it('N1 rechaza asientos inválidos', () => {
    expect(() => validarAsientos(0)).toThrow(BadRequestException);
    expect(() => validarAsientos(1.5)).toThrow(BadRequestException);
    expect(() => validarAsientos(3)).not.toThrow();
  });

  it('N2 exige vencimiento posterior al inicio', () => {
    const a = new Date('2026-01-01T00:00:00.000Z');
    const b = new Date('2026-01-01T00:00:00.000Z');
    expect(() => validarVentanaLicencia(a, b)).toThrow(BadRequestException);
    expect(() =>
      validarVentanaLicencia(a, new Date('2026-02-01T00:00:00.000Z')),
    ).not.toThrow();
  });

  it('N3/N9 calcula vigencia y alertas', () => {
    const base = {
      activo: true,
      asientosTotales: 5,
      asientosUsados: 1,
      fechaVencimiento: new Date('2026-11-30T00:00:00.000Z'),
    };
    expect(estadoVigencia(base, hoy)).toBe('PROXIMA_A_VENCER');
    expect(alertasLicencia(base, hoy)).toContain('PROXIMA_A_VENCER');
    expect(
      estadoVigencia(
        { ...base, fechaVencimiento: new Date('2026-10-01T00:00:00.000Z') },
        hoy,
      ),
    ).toBe('VENCIDA');
    expect(
      estadoVigencia({ ...base, asientosUsados: 5, fechaVencimiento: new Date('2027-01-01') }, hoy),
    ).toBe('SIN_ASIENTOS');
  });

  it('N4 bloquea sin asientos', () => {
    expect(() =>
      validarAsientoLibre({
        codigo: 'LIC-0001',
        asientosTotales: 2,
        asientosUsados: 2,
      }),
    ).toThrow(ConflictException);
  });

  it('N5 valida destino según tipo', () => {
    expect(() =>
      validarDestino(TipoAsientoLicencia.USUARIO, TipoDestinoLicencia.EQUIPO, {
        equipoId: 'x',
      }),
    ).toThrow(BadRequestException);
    expect(() =>
      validarDestino(TipoAsientoLicencia.USUARIO, TipoDestinoLicencia.USUARIO, {
        medicoId: 'm1',
      }),
    ).not.toThrow();
    expect(() =>
      validarDestino(
        TipoAsientoLicencia.CONCURRENTE,
        TipoDestinoLicencia.AREA,
        { area: 'Lab' },
      ),
    ).not.toThrow();
  });

  it('N6 valida médico y equipo', () => {
    expect(() =>
      validarMedicoDestino(
        { activo: false, centroId: 'c1', nombre: 'Dr X' },
        'c1',
      ),
    ).toThrow(BadRequestException);
    expect(() =>
      validarEquipoDestino(
        {
          tipo: TipoRecurso.EQUIPO,
          centroId: 'c1',
          estadoEquipo: EstadoEquipo.BAJA,
          nombre: 'ECG',
        },
        'c1',
      ),
    ).toThrow(BadRequestException);
  });

  it('N3 rechaza licencia vencida o software inactivo', () => {
    expect(() =>
      validarLicenciaAsignable(
        { nombre: 'HIS', activo: false },
        {
          codigo: 'LIC-1',
          activo: true,
          fechaVencimiento: new Date('2027-01-01'),
          asientosTotales: 2,
          asientosUsados: 0,
        },
        hoy,
      ),
    ).toThrow(ConflictException);
  });

  it('N8 solo libera activas', () => {
    expect(() =>
      validarLiberacion({ codigo: 'ASG-1', activa: false }),
    ).toThrow(ConflictException);
  });
});
