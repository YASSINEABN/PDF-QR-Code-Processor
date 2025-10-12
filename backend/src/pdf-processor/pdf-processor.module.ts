import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PdfProcessorController } from './pdf-processor.controller';
import { PdfProcessorService } from './pdf-processor.service';
import { ProgressGateway } from './progress.gateway';
import { ProcessingResult, ProcessingResultSchema } from '../schemas/processing-result.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ProcessingResult.name, schema: ProcessingResultSchema }
    ]),
  ],
  controllers: [PdfProcessorController],
  providers: [PdfProcessorService, ProgressGateway],
})
export class PdfProcessorModule {}
