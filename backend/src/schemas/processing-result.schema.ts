import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ProcessingResultDocument = ProcessingResult & Document;

@Schema()
export class QrCodeData {
  @Prop({ required: true })
  code: string;

  @Prop({ 
    required: true, 
    enum: ['Valid', 'Invalid', 'Unreadable', 'Duplicate'] 
  })
  status: string;

  @Prop({ required: true })
  pageNumber: number;

  @Prop({ required: true })
  imageBase64: string;

  @Prop()
  scaleUsed?: number;

  @Prop()
  version?: string;

  @Prop({ type: Object })
  location?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

@Schema()
export class Summary {
  @Prop({ required: true, default: 0 })
  total: number;

  @Prop({ required: true, default: 0 })
  valid: number;

  @Prop({ required: true, default: 0 })
  invalid: number;

  @Prop({ required: true, default: 0 })
  unreadable: number;

  @Prop({ required: true, default: 0 })
  duplicate: number;
}

@Schema({ timestamps: true })
export class ProcessingResult {
  @Prop({ required: true })
  fileName: string;

  @Prop({ required: true })
  totalPages: number;

  @Prop({ type: [QrCodeData], default: [] })
  qrCodes: QrCodeData[];

  @Prop({ type: Summary, required: true })
  summary: Summary;

  @Prop({ required: true })
  processingTime: number;

  @Prop()
  uploadDate: Date;
}

export const ProcessingResultSchema = SchemaFactory.createForClass(ProcessingResult);
