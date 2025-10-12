# Backend - PDF QR Code Processor

NestJS backend for processing PDF files and detecting QR codes.

## Setup

### Install Dependencies
```bash
npm install
```

### Environment Configuration
```bash
cp .env.example .env
```

Edit `.env`:
```env
PORT=3001
MONGODB_URI=mongodb://localhost:27017/pdf-qr-processor
CORS_ORIGIN=http://localhost:3000
MAX_FILE_SIZE=10485760
```

### Create Upload Directory
```bash
mkdir -p uploads
```

### Start Development Server
```bash
npm run start:dev
```

Server runs on `http://localhost:3001`

## API Endpoints

### Upload PDF
```
POST /api/upload?sessionId={sessionId}
Content-Type: multipart/form-data
Body: file (PDF)
```

### Get Result
```
GET /api/results/:id
```

### Get All Results
```
GET /api/results
```

## WebSocket Events

Client listens to:
- `progress-{sessionId}`: Progress updates
- `complete-{sessionId}`: Processing complete
- `error-{sessionId}`: Error occurred

## Project Structure

```
src/
├── pdf-processor/
│   ├── pdf-processor.controller.ts  # HTTP endpoints
│   ├── pdf-processor.service.ts     # Business logic
│   ├── pdf-processor.module.ts      # Module definition
│   └── progress.gateway.ts          # WebSocket gateway
├── schemas/
│   └── processing-result.schema.ts  # MongoDB schema
├── app.module.ts                     # Main module
└── main.ts                          # Entry point
```

## Dependencies

- **@nestjs/core**: NestJS framework
- **@nestjs/mongoose**: MongoDB integration
- **@nestjs/websockets**: WebSocket support
- **pdf-qr**: PDF QR code detection
- **multer**: File upload handling
- **canvas**: Image processing
