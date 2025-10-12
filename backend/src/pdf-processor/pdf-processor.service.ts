import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ProcessingResult, ProcessingResultDocument } from '../schemas/processing-result.schema';
import { ProgressGateway } from './progress.gateway';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.js';
import * as jsQR from 'jsqr';
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('canvas');

// Set up PDF.js worker
if (typeof window === 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = path.join(
    require.resolve('pdfjs-dist/package.json'),
    '..',
    'legacy/build/pdf.worker.js'
  );
}

@Injectable()
export class PdfProcessorService {
  constructor(
    @InjectModel(ProcessingResult.name)
    private processingResultModel: Model<ProcessingResultDocument>,
    private progressGateway: ProgressGateway,
  ) {}

  async processPdf(file: Express.Multer.File, sessionId: string): Promise<string> {
    const startTime = Date.now();
    const fileName = file.originalname;
    
    console.log('[PDF Processor] Starting PDF processing:', {
      fileName,
      sessionId,
      filePath: file.path,
    });
    
    try {
      // Emit initial progress
      this.progressGateway.sendProgress(sessionId, {
        status: 'started',
        message: 'Processing PDF...',
        progress: 0,
      });
      
      console.log('[PDF Processor] Initial progress emitted');

      // Configuration for PDF-QR processing
      const configs = {
        scale: {
          once: false,
          start: 1,
          step: 0.5,
          stop: 3,
        },
        resultOpts: {
          singleCodeInPage: false,
          multiCodesInPage: true,
          maxCodesInPage: 10,
        },
        improve: true,
        jsQR: {},
      };

      // Process PDF with QR detection
      console.log('[PDF Processor] Starting decodePdfDocument...');
      const result = await this.decodePdfDocument(file.path, configs, sessionId);
      console.log('[PDF Processor] Decoding completed:', {
        success: result.success,
        totalPages: result.totalPages,
        codesFound: result.codes?.length || 0,
      });
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to process PDF');
      }

      // Classify QR codes
      const classifiedCodes = this.classifyQrCodes(result);
      
      // Calculate summary
      const summary = this.calculateSummary(classifiedCodes);
      
      // Extract QR code images as base64
      const qrCodesWithImages = await this.extractQrCodeImages(
        file.path,
        classifiedCodes,
        result.codesDetailed || []
      );

      const processingTime = Date.now() - startTime;

      console.log(`[PDF Processor] Preparing to save results:`, {
        fileName,
        totalPages: result.totalPages,
        totalQrCodes: qrCodesWithImages.length,
        summary,
        processingTime: `${processingTime}ms`,
      });

      // Save to MongoDB
      const processingResult = new this.processingResultModel({
        fileName,
        totalPages: result.totalPages || Object.keys(result.codesByPage || {}).length || 0,
        qrCodes: qrCodesWithImages,
        summary,
        processingTime,
        uploadDate: new Date(),
      });

      const savedResult = await processingResult.save();
      console.log(`[PDF Processor] Results saved to MongoDB with ID: ${savedResult._id.toString()}`);

      // Clean up uploaded file
      fs.unlinkSync(file.path);

      // Emit completion
      this.progressGateway.sendComplete(sessionId, savedResult._id.toString());

      return savedResult._id.toString();
    } catch (error) {
      // Clean up uploaded file on error
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      
      this.progressGateway.sendError(sessionId, error.message);
      throw error;
    }
  }

  private async decodePdfDocument(filePath: string, configs: any, sessionId: string): Promise<any> {
    try {
      // Resolve absolute path for PDF.js
      const absolutePath = path.isAbsolute(filePath) ? filePath : path.resolve(filePath);
      console.log('[PDF Processor] Reading file:', absolutePath);
      
      if (!fs.existsSync(absolutePath)) {
        throw new Error(`File not found: ${absolutePath}`);
      }
      
      const fileBuffer = fs.readFileSync(absolutePath);
      console.log('[PDF Processor] File read successfully, size:', fileBuffer.length, 'bytes');
      
      const loadingTask = pdfjsLib.getDocument({ data: fileBuffer });
      console.log('[PDF Processor] Loading PDF document...');
      const pdfDocument = await loadingTask.promise;
      console.log('[PDF Processor] PDF loaded successfully');
      
      const totalPages = pdfDocument.numPages;
      const result = {
        success: true,
        codes: [],
        codesDetailed: [],
        codesByPage: {},
        totalPages,
      };

      // Process each page
      console.log('[PDF Processor] Processing', totalPages, 'pages...');
      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        console.log('[PDF Processor] Processing page', pageNum, '/', totalPages);
        const page = await pdfDocument.getPage(pageNum);
        result.codesByPage[pageNum] = [];

        // Emit progress
        this.progressGateway.sendProgress(sessionId, {
          status: 'processing',
          message: `Processing page ${pageNum} of ${totalPages}...`,
          progress: Math.min((pageNum / totalPages) * 90, 95),
          currentPage: pageNum,
        });

        // Try different scales to detect ALL QR codes in dense layouts (100+ per page)
        // Base configuration (59 codes) + one more scale for improvement
        const foundCodesOnPage = new Set<string>();
        const scales = configs.scale.once 
          ? [configs.scale.value]
          : [1.5, 2, 2.5, 3, 3.5]; // Added 3.5 to catch more codes

        for (const scale of scales) {
          const viewport = page.getViewport({ scale });
          const canvas = createCanvas(viewport.width, viewport.height);
          const context = canvas.getContext('2d');

          await page.render({
            canvasContext: context,
            viewport: viewport,
          }).promise;

          const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
          
          // Scan the entire page for QR codes using sliding window approach
          const detectedCodes = this.scanForMultipleQrCodes(imageData, pageNum, scale, sessionId);
          
          // Add unique codes found at this scale
          let newCodesAtScale = 0;
          for (const codeDetail of detectedCodes) {
            if (!foundCodesOnPage.has(codeDetail.code)) {
              foundCodesOnPage.add(codeDetail.code);
              result.codes.push(codeDetail.code);
              result.codesDetailed.push(codeDetail);
              result.codesByPage[pageNum].push(codeDetail.code);
              newCodesAtScale++;
            }
          }
          
          console.log(`[PDF Processor] Page ${pageNum} scale ${scale}: ${newCodesAtScale} new codes, ${foundCodesOnPage.size} total`);
          
          // Continue through all scales to maximize detection
          // Don't early exit for dense QR code layouts
        }
        
        console.log(`[PDF Processor] Page ${pageNum}: Found ${foundCodesOnPage.size} unique QR code(s)`);
      }

      console.log('[PDF Processor] All pages processed');
      return result;
    } catch (error) {
      console.error('[PDF Processor] Error in decodePdfDocument:', error);
      throw new Error(`PDF processing failed: ${error.message}`);
    }
  }

  private scanForMultipleQrCodes(imageData: ImageData, pageNum: number, scale: number, sessionId?: string): any[] {
    const detectedCodes = [];
    const width = imageData.width;
    const height = imageData.height;
    const foundCodesInRegions = new Set<string>();
    
    // Create main canvas once
    const mainCanvas = createCanvas(width, height);
    const mainCtx = mainCanvas.getContext('2d');
    mainCtx.putImageData(imageData, 0, 0);
    
    // Single window size per scale - simple and effective
    const windowSize = scale >= 3 ? 250 : scale >= 2.5 ? 220 : 200;
    const stepSize = Math.floor(windowSize * 0.5); // 50% overlap
    
    const numRows = Math.ceil((height - windowSize) / stepSize) + 1;
    const numCols = Math.ceil((width - windowSize) / stepSize) + 1;
    const totalWindows = numRows * numCols;
    
    let windowsProcessed = 0;
    
    console.log(`[QR Scanner] Page ${pageNum} at scale ${scale}: Using sliding window ${windowSize}x${windowSize}px with ${stepSize}px steps (${numRows}x${numCols} = ${totalWindows} windows)`);
    
    // Sliding window scan
    for (let row = 0; row < numRows; row++) {
      for (let col = 0; col < numCols; col++) {
        try {
          const x = col * stepSize;
          const y = row * stepSize;
          
          // Calculate actual window dimensions
          const actualWidth = Math.min(windowSize, width - x);
          const actualHeight = Math.min(windowSize, height - y);
          
          // Skip windows that are too small
          if (actualWidth < 100 || actualHeight < 100) continue;
          
          windowsProcessed++;
          
          // Send heartbeat progress update every 200 windows to keep connection alive
          if (sessionId && windowsProcessed % 200 === 0) {
            this.progressGateway.sendProgress(sessionId, {
              status: 'scanning',
              message: `Scanning page ${pageNum} at scale ${scale} (${detectedCodes.length} codes found)`,
              progress: Math.min((windowsProcessed / totalWindows) * 5 + 50, 90),
              currentPage: pageNum,
            });
          }
          
          // Extract window region
          const windowCanvas = createCanvas(actualWidth, actualHeight);
          const windowCtx = windowCanvas.getContext('2d');
          windowCtx.drawImage(
            mainCanvas,
            x, y, actualWidth, actualHeight,
            0, 0, actualWidth, actualHeight
          );
          
          const windowImageData = windowCtx.getImageData(0, 0, actualWidth, actualHeight);
          const qrCode = jsQR.default(windowImageData.data, actualWidth, actualHeight);
          
          if (qrCode && !foundCodesInRegions.has(qrCode.data)) {
            foundCodesInRegions.add(qrCode.data);
            detectedCodes.push({
              code: qrCode.data,
              page: pageNum,
              scale: scale,
              version: qrCode.version || 'unknown',
              location: `window-${row}x${col}`,
              position: { x, y },
            });
          }
        } catch (err) {
          // Skip this window if there's an error
          continue;
        }
      }
    }
    
    console.log(`[QR Scanner] Page ${pageNum} scale ${scale}: Found ${detectedCodes.length} unique QR codes`);
    return detectedCodes;
  }

  private classifyQrCodes(result: any): any[] {
    const seenCodes = new Map<string, { page: number, index: number }>();
    const classified = [];

    const codesDetailed = result.codesDetailed || [];
    
    console.log(`[QR Classifier] Processing ${codesDetailed.length} detected QR codes`);

    // First pass: classify all codes
    for (let i = 0; i < codesDetailed.length; i++) {
      const codeDetail = codesDetailed[i];
      const code = codeDetail.code;
      const pageNumber = codeDetail.page;
      
      // First check if code is valid (not empty)
      if (!code || code.trim() === '') {
        classified.push({
          code: code || '',
          status: 'Invalid',
          pageNumber,
          scaleUsed: codeDetail.scale,
          version: codeDetail.version,
          location: codeDetail.location,
          position: codeDetail.position,
        });
        console.log(`[QR Classifier] Page ${pageNumber}: Invalid QR code (empty)`);
        continue;
      }

      // Check if it's a duplicate
      if (seenCodes.has(code)) {
        const firstOccurrence = seenCodes.get(code);
        classified.push({
          code,
          status: 'Duplicate',
          pageNumber,
          scaleUsed: codeDetail.scale,
          version: codeDetail.version,
          location: codeDetail.location,
          position: codeDetail.position,
          firstSeenOnPage: firstOccurrence.page,
        });
        console.log(`[QR Classifier] Page ${pageNumber}: Duplicate QR code "${code.substring(0, 30)}..." (first seen on page ${firstOccurrence.page})`);
      } else {
        // Mark as Valid (unique)
        seenCodes.set(code, { page: pageNumber, index: i });
        classified.push({
          code,
          status: 'Valid',
          pageNumber,
          scaleUsed: codeDetail.scale,
          version: codeDetail.version,
          location: codeDetail.location,
          position: codeDetail.position,
        });
        console.log(`[QR Classifier] Page ${pageNumber}: Valid (unique) QR code "${code.substring(0, 30)}..."`);
      }
    }

    // Check for unreadable pages (pages where no QR code was found)
    if (result.codesByPage) {
      const totalPages = result.totalPages || Object.keys(result.codesByPage).length;
      let unreadableCount = 0;
      
      for (const page in result.codesByPage) {
        if (result.codesByPage[page].length === 0) {
          classified.push({
            code: '',
            status: 'Unreadable',
            pageNumber: parseInt(page),
            scaleUsed: 0,
            version: null,
            location: null,
            position: null,
          });
          unreadableCount++;
          console.log(`[QR Classifier] Page ${page}: Unreadable (no QR codes found)`);
        }
      }
      
      if (unreadableCount > 0) {
        console.log(`[QR Classifier] Found ${unreadableCount} unreadable page(s)`);
      }
    }

    console.log(`[QR Classifier] Classification complete: ${classified.length} total entries`);
    return classified;
  }

  private calculateSummary(classifiedCodes: any[]): any {
    const summary = {
      total: classifiedCodes.length,
      valid: 0,
      invalid: 0,
      unreadable: 0,
      duplicate: 0,
    };

    console.log(`[Summary Calculator] Calculating summary for ${classifiedCodes.length} classified codes`);

    for (const code of classifiedCodes) {
      switch (code.status) {
        case 'Valid':
          summary.valid++;
          break;
        case 'Invalid':
          summary.invalid++;
          break;
        case 'Unreadable':
          summary.unreadable++;
          break;
        case 'Duplicate':
          summary.duplicate++;
          break;
        default:
          console.warn(`[Summary Calculator] Unknown status: ${code.status}`);
      }
    }

    console.log(`[Summary Calculator] Summary:`, {
      total: summary.total,
      valid: summary.valid,
      duplicate: summary.duplicate,
      invalid: summary.invalid,
      unreadable: summary.unreadable,
    });

    return summary;
  }

  private async extractQrCodeImages(
    pdfPath: string,
    classifiedCodes: any[],
    codesDetailed: any[]
  ): Promise<any[]> {
    const qrCodesWithImages = [];

    // For now, we'll create placeholder base64 images
    // In a production environment, you would extract actual QR code images from the PDF
    const placeholderCanvas = createCanvas(200, 200);
    const ctx = placeholderCanvas.getContext('2d');
    
    for (const code of classifiedCodes) {
      // Create a simple placeholder image for each QR code
      ctx.fillStyle = code.status === 'Valid' ? '#4CAF50' : 
                      code.status === 'Duplicate' ? '#FF9800' : 
                      code.status === 'Invalid' ? '#F44336' : '#9E9E9E';
      ctx.fillRect(0, 0, 200, 200);
      
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(code.status, 100, 90);
      ctx.fillText(`Page ${code.pageNumber}`, 100, 110);
      
      if (code.code) {
        ctx.font = '10px Arial';
        const maxWidth = 180;
        const codeText = code.code.length > 30 ? code.code.substring(0, 30) + '...' : code.code;
        ctx.fillText(codeText, 100, 130);
      }

      const imageBase64 = placeholderCanvas.toDataURL();

      qrCodesWithImages.push({
        code: code.code || 'N/A',
        status: code.status,
        pageNumber: code.pageNumber,
        imageBase64,
        scaleUsed: code.scaleUsed,
        version: code.version,
        location: code.position ? {
          x: code.position.x,
          y: code.position.y,
          width: 0,
          height: 0,
        } : undefined,
      });
    }

    return qrCodesWithImages;
  }

  async getResult(id: string): Promise<ProcessingResult> {
    return this.processingResultModel.findById(id).exec();
  }

  async getAllResults(): Promise<ProcessingResult[]> {
    return this.processingResultModel.find().sort({ uploadDate: -1 }).exec();
  }
}
