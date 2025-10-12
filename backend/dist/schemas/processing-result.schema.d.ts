import { Document } from 'mongoose';
export type ProcessingResultDocument = ProcessingResult & Document;
export declare class QrCodeData {
    code: string;
    status: string;
    pageNumber: number;
    imageBase64: string;
    scaleUsed?: number;
    version?: string;
    location?: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
}
export declare class Summary {
    total: number;
    valid: number;
    invalid: number;
    unreadable: number;
    duplicate: number;
}
export declare class ProcessingResult {
    fileName: string;
    totalPages: number;
    qrCodes: QrCodeData[];
    summary: Summary;
    processingTime: number;
    uploadDate: Date;
}
export declare const ProcessingResultSchema: import("mongoose").Schema<ProcessingResult, import("mongoose").Model<ProcessingResult, any, any, any, Document<unknown, any, ProcessingResult, any, {}> & ProcessingResult & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, ProcessingResult, Document<unknown, {}, import("mongoose").FlatRecord<ProcessingResult>, {}, import("mongoose").ResolveSchemaOptions<import("mongoose").DefaultSchemaOptions>> & import("mongoose").FlatRecord<ProcessingResult> & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}>;
