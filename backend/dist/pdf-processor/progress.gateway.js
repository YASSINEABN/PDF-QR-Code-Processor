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
exports.ProgressGateway = void 0;
const websockets_1 = require("@nestjs/websockets");
const socket_io_1 = require("socket.io");
let ProgressGateway = class ProgressGateway {
    handleConnection(client) {
        console.log(`[WebSocket] Client connected: ${client.id}`);
    }
    handleDisconnect(client) {
        console.log(`[WebSocket] Client disconnected: ${client.id}`);
    }
    sendProgress(sessionId, data) {
        const connectedClients = this.server.sockets.sockets.size;
        console.log(`[WebSocket] Sending progress to ${sessionId} (${connectedClients} clients connected):`, data);
        this.server.emit(`progress-${sessionId}`, data);
    }
    sendComplete(sessionId, resultId) {
        const connectedClients = this.server.sockets.sockets.size;
        console.log(`[WebSocket] Sending complete to ${sessionId} (${connectedClients} clients connected):`, resultId);
        if (connectedClients === 0) {
            console.warn(`[WebSocket] WARNING: No clients connected when trying to send complete event!`);
        }
        this.server.emit(`complete-${sessionId}`, { resultId });
        console.log(`[WebSocket] Complete event emitted successfully`);
    }
    sendError(sessionId, error) {
        const connectedClients = this.server.sockets.sockets.size;
        console.log(`[WebSocket] Sending error to ${sessionId} (${connectedClients} clients connected):`, error);
        this.server.emit(`error-${sessionId}`, { error });
    }
};
exports.ProgressGateway = ProgressGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", socket_io_1.Server)
], ProgressGateway.prototype, "server", void 0);
exports.ProgressGateway = ProgressGateway = __decorate([
    (0, websockets_1.WebSocketGateway)({
        cors: {
            origin: '*',
            credentials: true,
        },
        pingTimeout: 3600000,
        pingInterval: 120000,
        connectTimeout: 300000,
        maxHttpBufferSize: 1e8,
        transports: ['websocket', 'polling'],
    })
], ProgressGateway);
//# sourceMappingURL=progress.gateway.js.map