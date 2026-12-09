import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { ReporteLicenciasQueryDto } from './dto/licencias.dto';
import { estadoVigencia, hoyRd, ymd } from './licencias-rules';

@Injectable()
export class LicenciasReportesService {
  constructor(private readonly prisma: PrismaService) {}

  async resumen(actor: AuthUser, query: ReporteLicenciasQueryDto) {
    const centroId =
      actor.role === Role.CENTRO_MEDICO ? actor.id : query.centroId;

    const whereLic = {
      ...(centroId ? { centroId } : {}),
      ...(query.softwareId ? { softwareId: query.softwareId } : {}),
    };

    const licencias = await this.prisma.licencia.findMany({
      where: whereLic,
      include: {
        software: { select: { id: true, codigo: true, nombre: true, categoria: true } },
        centro: { select: { id: true, fullName: true } },
        asignaciones: {
          where: { activa: true },
          include: {
            medico: { select: { nombre: true } },
            equipo: { select: { nombre: true, codigo: true } },
          },
        },
      },
      orderBy: { fechaVencimiento: 'asc' },
    });

    const hoy = hoyRd();
    const items = licencias.map((l) => {
      const estado = estadoVigencia(l, hoy);
      return {
        id: l.id,
        codigo: l.codigo,
        software: l.software,
        centro: l.centro,
        tipoAsiento: l.tipoAsiento,
        asientosTotales: l.asientosTotales,
        asientosUsados: l.asientosUsados,
        asientosLibres: Math.max(0, l.asientosTotales - l.asientosUsados),
        usoPct:
          l.asientosTotales === 0
            ? 0
            : Math.round((l.asientosUsados / l.asientosTotales) * 100),
        fechaInicio: ymd(l.fechaInicio),
        fechaVencimiento: ymd(l.fechaVencimiento),
        costo: Number(l.costo),
        estadoVigencia: estado,
        asignacionesActivas: l.asignaciones.map((a) => ({
          codigo: a.codigo,
          tipoDestino: a.tipoDestino,
          destino:
            a.medico?.nombre ||
            (a.equipo ? `${a.equipo.codigo} ${a.equipo.nombre}` : null) ||
            a.area ||
            '—',
        })),
      };
    });

    const valorTotal = items.reduce((s, i) => s + i.costo, 0);
    const resumen = {
      totalLicencias: items.length,
      vigentes: items.filter((i) => i.estadoVigencia === 'VIGENTE').length,
      proximasAVencer: items.filter((i) => i.estadoVigencia === 'PROXIMA_A_VENCER')
        .length,
      vencidas: items.filter((i) => i.estadoVigencia === 'VENCIDA').length,
      sinAsientos: items.filter((i) => i.estadoVigencia === 'SIN_ASIENTOS').length,
      inactivas: items.filter((i) => i.estadoVigencia === 'INACTIVA').length,
      asientosTotales: items.reduce((s, i) => s + i.asientosTotales, 0),
      asientosUsados: items.reduce((s, i) => s + i.asientosUsados, 0),
      valorTotal: Math.round(valorTotal * 100) / 100,
    };

    const porSoftware = Object.values(
      items.reduce<
        Record<
          string,
          {
            softwareId: string;
            nombre: string;
            licencias: number;
            asientosUsados: number;
            asientosTotales: number;
            costo: number;
          }
        >
      >((acc, i) => {
        const key = i.software.id;
        if (!acc[key]) {
          acc[key] = {
            softwareId: key,
            nombre: i.software.nombre,
            licencias: 0,
            asientosUsados: 0,
            asientosTotales: 0,
            costo: 0,
          };
        }
        acc[key].licencias += 1;
        acc[key].asientosUsados += i.asientosUsados;
        acc[key].asientosTotales += i.asientosTotales;
        acc[key].costo += i.costo;
        return acc;
      }, {}),
    ).map((r) => ({ ...r, costo: Math.round(r.costo * 100) / 100 }));

    return {
      generadoEn: new Date().toISOString(),
      resumen,
      porSoftware,
      proximasAVencer: items.filter((i) => i.estadoVigencia === 'PROXIMA_A_VENCER'),
      vencidas: items.filter((i) => i.estadoVigencia === 'VENCIDA'),
      items,
    };
  }

  async resumenCsv(actor: AuthUser, query: ReporteLicenciasQueryDto) {
    const data = await this.resumen(actor, query);
    const lines = [
      'Resumen de licencias',
      `Total,${data.resumen.totalLicencias}`,
      `Vigentes,${data.resumen.vigentes}`,
      `Proximas a vencer,${data.resumen.proximasAVencer}`,
      `Vencidas,${data.resumen.vencidas}`,
      `Sin asientos,${data.resumen.sinAsientos}`,
      `Asientos usados,${data.resumen.asientosUsados}`,
      `Asientos totales,${data.resumen.asientosTotales}`,
      `Valor total (DOP),${data.resumen.valorTotal.toFixed(2)}`,
      '',
      'Codigo,Software,Centro,Tipo,Usados,Totales,Inicio,Vence,Estado,Costo',
      ...data.items.map(
        (i) =>
          `${i.codigo},${csv(i.software.nombre)},${csv(i.centro.fullName)},${i.tipoAsiento},${i.asientosUsados},${i.asientosTotales},${i.fechaInicio},${i.fechaVencimiento},${i.estadoVigencia},${i.costo.toFixed(2)}`,
      ),
    ];
    return '\uFEFF' + lines.join('\r\n');
  }
}

function csv(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}
