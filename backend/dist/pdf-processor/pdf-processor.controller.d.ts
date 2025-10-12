import { PdfProcessorService } from './pdf-processor.service';
export declare class PdfProcessorController {
    private readonly pdfProcessorService;
    constructor(pdfProcessorService: PdfProcessorService);
    uploadFile(file: Express.Multer.File, sessionId: string): Promise<{
        success: boolean;
        message: string;
        sessionId: string;
    }>;
    getResult(id: string): Promise<import("../schemas/processing-result.schema").ProcessingResult>;
    getAllResults(): Promise<import("../schemas/processing-result.schema").ProcessingResult[]>;
}
