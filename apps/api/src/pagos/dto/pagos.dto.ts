import { EstadoPago, MetodoPago } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination.dto';

export class CrearPagoDto {
  @IsUUID()
  citaId!: string;

  @IsEnum(MetodoPago)
  metodo!: MetodoPago;

  /** Sandbox: 4 dígitos. Si es 0000 el pago falla; cualquier otro completa. */
  @IsOptional()
  @IsString()
  @Length(4, 4)
  @Matches(/^\d{4}$/)
  tarjetaUltimos4?: string;
}

export class ListPagosQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(EstadoPago)
  estado?: EstadoPago;

  @IsOptional()
  @IsUUID()
  citaId?: string;
}
