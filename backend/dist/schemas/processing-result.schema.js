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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProcessingResultSchema = exports.ProcessingResult = exports.Summary = exports.QrCodeData = void 0;
const mongoose_1 = require("@nestjs/mongoose");
let QrCodeData = class QrCodeData {
};
exports.QrCodeData = QrCodeData;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], QrCodeData.prototype, "code", void 0);
__decorate([
    (0, mongoose_1.Prop)({
        required: true,
        enum: ['Valid', 'Invalid', 'Unreadable', 'Duplicate']
    }),
    __metadata("design:type", String)
], QrCodeData.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], QrCodeData.prototype, "pageNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], QrCodeData.prototype, "imageBase64", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], QrCodeData.prototype, "scaleUsed", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], QrCodeData.prototype, "version", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Object }),
    __metadata("design:type", Object)
], QrCodeData.prototype, "location", void 0);
exports.QrCodeData = QrCodeData = __decorate([
    (0, mongoose_1.Schema)()
], QrCodeData);
let Summary = class Summary {
};
exports.Summary = Summary;
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 0 }),
    __metadata("design:type", Number)
], Summary.prototype, "total", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 0 }),
    __metadata("design:type", Number)
], Summary.prototype, "valid", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 0 }),
    __metadata("design:type", Number)
], Summary.prototype, "invalid", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 0 }),
    __metadata("design:type", Number)
], Summary.prototype, "unreadable", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 0 }),
    __metadata("design:type", Number)
], Summary.prototype, "duplicate", void 0);
exports.Summary = Summary = __decorate([
    (0, mongoose_1.Schema)()
], Summary);
let ProcessingResult = class ProcessingResult {
};
exports.ProcessingResult = ProcessingResult;
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], ProcessingResult.prototype, "fileName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], ProcessingResult.prototype, "totalPages", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: [QrCodeData], default: [] }),
    __metadata("design:type", Array)
], ProcessingResult.prototype, "qrCodes", void 0);
__decorate([
    (0, mongoose_1.Prop)({ type: Summary, required: true }),
    __metadata("design:type", Summary)
], ProcessingResult.prototype, "summary", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], ProcessingResult.prototype, "processingTime", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], ProcessingResult.prototype, "uploadDate", void 0);
exports.ProcessingResult = ProcessingResult = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true })
], ProcessingResult);
exports.ProcessingResultSchema = mongoose_1.SchemaFactory.createForClass(ProcessingResult);
//# sourceMappingURL=processing-result.schema.js.map