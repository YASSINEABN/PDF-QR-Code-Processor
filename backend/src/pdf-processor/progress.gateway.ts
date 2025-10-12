import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*', // Allow all origins in development
    credentials: true,
  },
  pingTimeout: 3600000, // 1 hour - effectively infinite for long processing
  pingInterval: 120000, // 2 minutes - keep connection alive
  connectTimeout: 300000, // 5 minutes - initial connection timeout
  maxHttpBufferSize: 1e8, // 100 MB - for large data transfers
  transports: ['websocket', 'polling'],
})
export class ProgressGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    console.log(`[WebSocket] Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`[WebSocket] Client disconnected: ${client.id}`);
  }

  sendProgress(sessionId: string, data: any) {
    const connectedClients = this.server.sockets.sockets.size;
    console.log(`[WebSocket] Sending progress to ${sessionId} (${connectedClients} clients connected):`, data);
    this.server.emit(`progress-${sessionId}`, data);
  }

  sendComplete(sessionId: string, resultId: string) {
    const connectedClients = this.server.sockets.sockets.size;
    console.log(`[WebSocket] Sending complete to ${sessionId} (${connectedClients} clients connected):`, resultId);
    
    if (connectedClients === 0) {
      console.warn(`[WebSocket] WARNING: No clients connected when trying to send complete event!`);
    }
    
    this.server.emit(`complete-${sessionId}`, { resultId });
    console.log(`[WebSocket] Complete event emitted successfully`);
  }

  sendError(sessionId: string, error: string) {
    const connectedClients = this.server.sockets.sockets.size;
    console.log(`[WebSocket] Sending error to ${sessionId} (${connectedClients} clients connected):`, error);
    this.server.emit(`error-${sessionId}`, { error });
  }
}
