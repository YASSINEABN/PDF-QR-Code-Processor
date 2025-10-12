import { OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
export declare class ProgressGateway implements OnGatewayConnection, OnGatewayDisconnect {
    server: Server;
    handleConnection(client: Socket): void;
    handleDisconnect(client: Socket): void;
    sendProgress(sessionId: string, data: any): void;
    sendComplete(sessionId: string, resultId: string): void;
    sendError(sessionId: string, error: string): void;
}
