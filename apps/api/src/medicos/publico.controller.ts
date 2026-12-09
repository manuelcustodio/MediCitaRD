import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Public } from '../auth/decorators';
import { ListMedicosQueryDto } from './dto/medicos.dto';
import { MedicosService } from './medicos.service';

/** Catálogo de médicos sin autenticación (propuesta de negocio / conversión). */
@Controller('publico')
export class PublicoController {
  constructor(private readonly medicos: MedicosService) {}

  @Public()
  @Get('medicos/especialidades')
  especialidades() {
    return this.medicos.especialidadesPublico();
  }

  @Public()
  @Get('medicos')
  list(@Query() query: ListMedicosQueryDto) {
    return this.medicos.listPublico(query);
  }

  @Public()
  @Get('medicos/:id')
  get(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.medicos.getPublico(id);
  }
}
