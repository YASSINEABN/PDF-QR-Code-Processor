"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PdfProcessorService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const processing_result_schema_1 = require("../schemas/processing-result.schema");
const progress_gateway_1 = require("./progress.gateway");
const pdfjsLib = __importStar(require("pdfjs-dist/legacy/build/pdf.js"));
const jsQR = __importStar(require("jsqr"));
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('canvas');
if (typeof window === 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = path.join(require.resolve('pdfjs-dist/package.json'), '..', 'legacy/build/pdf.worker.js');
}
let PdfProcessorService = class PdfProcessorService {
    constructor(processingResultModel, progressGateway) {
        this.processingResultModel = processingResultModel;
        this.progressGateway = progressGateway;
    }
    async processPdf(file, sessionId) {
        const startTime = Date.now();
        const fileName = file.originalname;
        console.log('[PDF Processor] Starting PDF processing:', {
            fileName,
            sessionId,
            filePath: file.path,
        });
        try {
            this.progressGateway.sendProgress(sessionId, {
                status: 'started',
                message: 'Processing PDF...',
                progress: 0,
            });
            console.log('[PDF Processor] Initial progress emitted');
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
            const classifiedCodes = this.classifyQrCodes(result);
            const summary = this.calculateSummary(classifiedCodes);
            const qrCodesWithImages = await this.extractQrCodeImages(file.path, classifiedCodes, result.codesDetailed || []);
            const processingTime = Date.now() - startTime;
            console.log(`[PDF Processor] Preparing to save results:`, {
                fileName,
                totalPages: result.totalPages,
                totalQrCodes: qrCodesWithImages.length,
                summary,
                processingTime: `${processingTime}ms`,
            });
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
            fs.unlinkSync(file.path);
            this.progressGateway.sendComplete(sessionId, savedResult._id.toString());
            return savedResult._id.toString();
        }
        catch (error) {
            if (fs.existsSync(file.path)) {
                fs.unlinkSync(file.path);
            }
            this.progressGateway.sendError(sessionId, error.message);
            throw error;
        }
    }
    async decodePdfDocument(filePath, configs, sessionId) {
        try {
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
            console.log('[PDF Processor] Processing', totalPages, 'pages...');
            for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
                console.log('[PDF Processor] Processing page', pageNum, '/', totalPages);
                const page = await pdfDocument.getPage(pageNum);
                result.codesByPage[pageNum] = [];
                this.progressGateway.sendProgress(sessionId, {
                    status: 'processing',
                    message: `Processing page ${pageNum} of ${totalPages}...`,
                    progress: Math.min((pageNum / totalPages) * 90, 95),
                    currentPage: pageNum,
                });
                const foundCodesOnPage = new Set();
                const scales = configs.scale.once
                    ? [configs.scale.value]
                    : [1.5, 2, 2.5, 3, 3.5];
                for (const scale of scales) {
                    const viewport = page.getViewport({ scale });
                    const canvas = createCanvas(viewport.width, viewport.height);
                    const context = canvas.getContext('2d');
                    await page.render({
                        canvasContext: context,
                        viewport: viewport,
                    }).promise;
                    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
                    const detectedCodes = this.scanForMultipleQrCodes(imageData, pageNum, scale, sessionId);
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
                }
                console.log(`[PDF Processor] Page ${pageNum}: Found ${foundCodesOnPage.size} unique QR code(s)`);
            }
            console.log('[PDF Processor] All pages processed');
            return result;
        }
        catch (error) {
            console.error('[PDF Processor] Error in decodePdfDocument:', error);
            throw new Error(`PDF processing failed: ${error.message}`);
        }
    }
    scanForMultipleQrCodes(imageData, pageNum, scale, sessionId) {
        const detectedCodes = [];
        const width = imageData.width;
        const height = imageData.height;
        const foundCodesInRegions = new Set();
        const mainCanvas = createCanvas(width, height);
        const mainCtx = mainCanvas.getContext('2d');
        mainCtx.putImageData(imageData, 0, 0);
        const windowSize = scale >= 3 ? 250 : scale >= 2.5 ? 220 : 200;
        const stepSize = Math.floor(windowSize * 0.5);
        const numRows = Math.ceil((height - windowSize) / stepSize) + 1;
        const numCols = Math.ceil((width - windowSize) / stepSize) + 1;
        const totalWindows = numRows * numCols;
        let windowsProcessed = 0;
        console.log(`[QR Scanner] Page ${pageNum} at scale ${scale}: Using sliding window ${windowSize}x${windowSize}px with ${stepSize}px steps (${numRows}x${numCols} = ${totalWindows} windows)`);
        for (let row = 0; row < numRows; row++) {
            for (let col = 0; col < numCols; col++) {
                try {
                    const x = col * stepSize;
                    const y = row * stepSize;
                    const actualWidth = Math.min(windowSize, width - x);
                    const actualHeight = Math.min(windowSize, height - y);
                    if (actualWidth < 100 || actualHeight < 100)
                        continue;
                    windowsProcessed++;
                    if (sessionId && windowsProcessed % 200 === 0) {
                        this.progressGateway.sendProgress(sessionId, {
                            status: 'scanning',
                            message: `Scanning page ${pageNum} at scale ${scale} (${detectedCodes.length} codes found)`,
                            progress: Math.min((windowsProcessed / totalWindows) * 5 + 50, 90),
                            currentPage: pageNum,
                        });
                    }
                    const windowCanvas = createCanvas(actualWidth, actualHeight);
                    const windowCtx = windowCanvas.getContext('2d');
                    windowCtx.drawImage(mainCanvas, x, y, actualWidth, actualHeight, 0, 0, actualWidth, actualHeight);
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
                }
                catch (err) {
                    continue;
                }
            }
        }
        console.log(`[QR Scanner] Page ${pageNum} scale ${scale}: Found ${detectedCodes.length} unique QR codes`);
        return detectedCodes;
    }
    classifyQrCodes(result) {
        const seenCodes = new Map();
        const classified = [];
        const codesDetailed = result.codesDetailed || [];
        console.log(`[QR Classifier] Processing ${codesDetailed.length} detected QR codes`);
        for (let i = 0; i < codesDetailed.length; i++) {
            const codeDetail = codesDetailed[i];
            const code = codeDetail.code;
            const pageNumber = codeDetail.page;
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
            }
            else {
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
    calculateSummary(classifiedCodes) {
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
    async extractQrCodeImages(pdfPath, classifiedCodes, codesDetailed) {
        const qrCodesWithImages = [];
        const placeholderCanvas = createCanvas(200, 200);
        const ctx = placeholderCanvas.getContext('2d');
        for (const code of classifiedCodes) {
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
    async getResult(id) {
        return this.processingResultModel.findById(id).exec();
    }
    async getAllResults() {
        return this.processingResultModel.find().sort({ uploadDate: -1 }).exec();
    }
};
exports.PdfProcessorService = PdfProcessorService;
exports.PdfProcessorService = PdfProcessorService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(processing_result_schema_1.ProcessingResult.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        progress_gateway_1.ProgressGateway])
], PdfProcessorService);
//# sourceMappingURL=pdf-processor.service.js.map