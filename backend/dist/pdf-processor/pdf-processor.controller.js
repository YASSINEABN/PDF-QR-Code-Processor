"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PdfProcessorController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const multer_1 = require("multer");
const pdf_processor_service_1 = require("./pdf-processor.service");
const uuid_1 = require("uuid");
let PdfProcessorController = class PdfProcessorController {
    constructor(pdfProcessorService) {
        this.pdfProcessorService = pdfProcessorService;
    }
    async uploadFile(file, sessionId) {
        if (!file) {
            throw new common_1.BadRequestException('No file uploaded');
        }
        if (!sessionId) {
            throw new common_1.BadRequestException('Session ID is required');
        }
        this.pdfProcessorService.processPdf(file, sessionId).catch(error => {
            console.error('[Upload Controller] Processing error:', error);
        });
        return {
            success: true,
            message: 'PDF upload successful, processing started',
            sessionId,
        };
    }
    async getResult(id) {
        const result = await this.pdfProcessorService.getResult(id);
        if (!result) {
            throw new common_1.BadRequestException('Result not found');
        }
        return result;
    }
    async getAllResults() {
        return this.pdfProcessorService.getAllResults();
    }
};
exports.PdfProcessorController = PdfProcessorController;
__decorate([
    (0, common_1.Post)('upload'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', {
        storage: (0, multer_1.diskStorage)({
            destination: './uploads',
            filename: (req, file, cb) => {
                const uniqueName = `${(0, uuid_1.v4)()}-${file.originalname}`;
                cb(null, uniqueName);
            },
        }),
        limits: {
            fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024,
        },
        fileFilter: (req, file, cb) => {
            if (file.mimetype !== 'application/pdf') {
                return cb(new common_1.BadRequestException('Only PDF files are allowed'), false);
            }
            cb(null, true);
        },
    })),
    __param(0, (0, common_1.UploadedFile)()),
    __param(1, (0, common_1.Query)('sessionId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], PdfProcessorController.prototype, "uploadFile", null);
__decorate([
    (0, common_1.Get)('results/:id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PdfProcessorController.prototype, "getResult", null);
__decorate([
    (0, common_1.Get)('results'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PdfProcessorController.prototype, "getAllResults", null);
exports.PdfProcessorController = PdfProcessorController = __decorate([
    (0, common_1.Controller)('api'),
    __metadata("design:paramtypes", [pdf_processor_service_1.PdfProcessorService])
], PdfProcessorController);
//# sourceMappingURL=pdf-processor.controller.js.map