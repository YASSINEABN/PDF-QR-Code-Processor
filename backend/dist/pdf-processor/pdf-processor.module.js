"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PdfProcessorModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const pdf_processor_controller_1 = require("./pdf-processor.controller");
const pdf_processor_service_1 = require("./pdf-processor.service");
const progress_gateway_1 = require("./progress.gateway");
const processing_result_schema_1 = require("../schemas/processing-result.schema");
let PdfProcessorModule = class PdfProcessorModule {
};
exports.PdfProcessorModule = PdfProcessorModule;
exports.PdfProcessorModule = PdfProcessorModule = __decorate([
    (0, common_1.Module)({
        imports: [
            mongoose_1.MongooseModule.forFeature([
                { name: processing_result_schema_1.ProcessingResult.name, schema: processing_result_schema_1.ProcessingResultSchema }
            ]),
        ],
        controllers: [pdf_processor_controller_1.PdfProcessorController],
        providers: [pdf_processor_service_1.PdfProcessorService, progress_gateway_1.ProgressGateway],
    })
], PdfProcessorModule);
//# sourceMappingURL=pdf-processor.module.js.map