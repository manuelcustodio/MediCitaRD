import { Module } from '@nestjs/common';
import { MedicosController } from './medicos.controller';
import { MedicosService } from './medicos.service';
import { PublicoController } from './publico.controller';

@Module({
  controllers: [MedicosController, PublicoController],
  providers: [MedicosService],
  exports: [MedicosService],
})
export class MedicosModule {}