import {
  Controller,
  Post,
  Get,
  Param,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { PdfProcessorService } from './pdf-processor.service';
import { v4 as uuidv4 } from 'uuid';

@Controller('api')
export class PdfProcessorController {
  constructor(private readonly pdfProcessorService: PdfProcessorService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const uniqueName = `${uuidv4()}-${file.originalname}`;
          cb(null, uniqueName);
        },
      }),
      limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB default
      },
      fileFilter: (req, file, cb) => {
        if (file.mimetype !== 'application/pdf') {
          return cb(new BadRequestException('Only PDF files are allowed'), false);
        }
        cb(null, true);
      },
    }),
  )
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Query('sessionId') sessionId: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    if (!sessionId) {
      throw new BadRequestException('Session ID is required');
    }

    // Start processing asynchronously (don't await)
    this.pdfProcessorService.processPdf(file, sessionId).catch(error => {
      console.error('[Upload Controller] Processing error:', error);
      // Error will be sent via WebSocket by the service
    });

    // Return immediately so the HTTP request doesn't timeout
    return {
      success: true,
      message: 'PDF upload successful, processing started',
      sessionId,
    };
  }

  @Get('results/:id')
  async getResult(@Param('id') id: string) {
    const result = await this.pdfProcessorService.getResult(id);
    if (!result) {
      throw new BadRequestException('Result not found');
    }
    return result;
  }

  @Get('results')
  async getAllResults() {
    return this.pdfProcessorService.getAllResults();
  }

  @Get('health')
  healthCheck() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'pdf-qr-processor',
    };
  }
}
