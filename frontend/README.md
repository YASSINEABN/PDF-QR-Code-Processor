# Frontend - PDF QR Code Processor

Next.js frontend application with Material-UI for PDF QR code processing.

## Setup

### Install Dependencies
```bash
npm install
```

### Environment Configuration
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=http://localhost:3001
```

### Start Development Server
```bash
npm run dev
```

Application runs on `http://localhost:3000`

## Build for Production

```bash
npm run build
npm start
```

## Project Structure

```
src/
├── app/
│   ├── layout.tsx           # Root layout with theme
│   ├── page.tsx             # Home page
│   └── globals.css          # Global styles
├── components/
│   ├── PdfUploader.tsx      # File upload component
│   └── ResultsDisplay.tsx   # Results display component
├── providers/
│   └── Providers.tsx        # React Query provider
└── theme.ts                 # MUI theme configuration
```

## Components

### PdfUploader
- Drag-and-drop file upload
- File validation (PDF only, max 10MB)
- Real-time progress tracking via WebSocket
- Upload status indicators

### ResultsDisplay
- Summary statistics cards
- QR code grid with images
- Status badges (Valid/Invalid/Duplicate/Unreadable)
- Detailed QR code information

## Features

- **Modern UI**: Material-UI components with custom theme
- **Responsive**: Mobile-first design
- **Real-time Updates**: WebSocket connection for progress
- **Type Safety**: Full TypeScript support
- **Data Fetching**: React Query for efficient data management
- **Optimistic UI**: Instant feedback on user actions

## Tech Stack

- Next.js 14 (App Router)
- Material-UI v5
- React Query (TanStack Query)
- Socket.IO Client
- Axios
- TypeScript
