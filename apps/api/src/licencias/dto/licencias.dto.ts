import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  CategoriaSoftware,
  TipoAsientoLicencia,
  TipoDestinoLicencia,
} from '@prisma/client';

export class CreateSoftwareDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nombre!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  proveedor!: string;

  @IsEnum(CategoriaSoftware)
  categoria!: CategoriaSoftware;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;
}

export class UpdateSoftwareDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  proveedor?: string;

  @IsOptional()
  @IsEnum(CategoriaSoftware)
  categoria?: CategoriaSoftware;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;
}

export class UpdateSoftwareEstadoDto {
  @IsBoolean()
  activo!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  motivo?: string;
}

export class CreateLicenciaDto {
  @IsUUID()
  softwareId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  clave?: string;

  @IsEnum(TipoAsientoLicencia)
  tipoAsiento!: TipoAsientoLicencia;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  asientosTotales!: number;

  @IsString()
  fechaInicio!: string;

  @IsString()
  fechaVencimiento!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costo!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notas?: string;
}

export class UpdateLicenciaDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  clave?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  asientosTotales?: number;

  @IsOptional()
  @IsString()
  fechaInicio?: string;

  @IsOptional()
  @IsString()
  fechaVencimiento?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costo?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notas?: string;
}

export class UpdateLicenciaEstadoDto {
  @IsBoolean()
  activo!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  motivo?: string;
}

export class AsignarLicenciaDto {
  @IsEnum(TipoDestinoLicencia)
  tipoDestino!: TipoDestinoLicencia;

  @ValidateIf((o: AsignarLicenciaDto) => o.tipoDestino === TipoDestinoLicencia.USUARIO)
  @IsUUID()
  medicoId?: string;

  @ValidateIf((o: AsignarLicenciaDto) => o.tipoDestino === TipoDestinoLicencia.EQUIPO)
  @IsUUID()
  equipoId?: string;

  @ValidateIf((o: AsignarLicenciaDto) => o.tipoDestino === TipoDestinoLicencia.AREA)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  area?: string;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  motivo!: string;
}

export class LiberarLicenciaDto {
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  motivo!: string;
}

export class ListSoftwareQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  texto?: string;

  @IsOptional()
  @IsEnum(CategoriaSoftware)
  categoria?: CategoriaSoftware;

  @IsOptional()
  @IsString()
  estado?: 'activo' | 'inactivo' | 'todos';

  @IsOptional()
  @IsUUID()
  centroId?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  pageSize?: number = 50;
}

export class ListLicenciasQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  texto?: string;

  @IsOptional()
  @IsUUID()
  softwareId?: string;

  @IsOptional()
  @IsEnum(TipoAsientoLicencia)
  tipoAsiento?: TipoAsientoLicencia;

  /** vigente | proxima | vencida | sin_asientos | inactiva */
  @IsOptional()
  @IsString()
  estado?: string;

  @IsOptional()
  @IsUUID()
  centroId?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  pageSize?: number = 50;
}

export class ListAsignacionesQueryDto {
  @IsOptional()
  @IsUUID()
  licenciaId?: string;

  @IsOptional()
  @IsEnum(TipoDestinoLicencia)
  tipoDestino?: TipoDestinoLicencia;

  @IsOptional()
  @IsString()
  estado?: 'activa' | 'liberada' | 'todas';

  @IsOptional()
  @IsString()
  @MaxLength(80)
  texto?: string;

  @IsOptional()
  @IsUUID()
  centroId?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  pageSize?: number = 50;
}

export class ReporteLicenciasQueryDto {
  @IsOptional()
  @IsUUID()
  centroId?: string;

  @IsOptional()
  @IsUUID()
  softwareId?: string;
}
