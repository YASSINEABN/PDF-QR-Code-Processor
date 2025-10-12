import { Model } from 'mongoose';
import { ProcessingResult, ProcessingResultDocument } from '../schemas/processing-result.schema';
import { ProgressGateway } from './progress.gateway';
export declare class PdfProcessorService {
    private processingResultModel;
    private progressGateway;
    constructor(processingResultModel: Model<ProcessingResultDocument>, progressGateway: ProgressGateway);
    processPdf(file: Express.Multer.File, sessionId: string): Promise<string>;
    private decodePdfDocument;
    private scanForMultipleQrCodes;
    private classifyQrCodes;
    private calculateSummary;
    private extractQrCodeImages;
    getResult(id: string): Promise<ProcessingResult>;
    getAllResults(): Promise<ProcessingResult[]>;
}
