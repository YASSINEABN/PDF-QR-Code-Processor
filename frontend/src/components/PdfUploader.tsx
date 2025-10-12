'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Box,
  Button,
  Typography,
  LinearProgress,
  Alert,
  Chip,
  Stack,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import { io, Socket } from 'socket.io-client';
import axios from 'axios';

interface PdfUploaderProps {
  onComplete: (resultId: string) => void;
}

interface ProgressData {
  status: string;
  message: string;
  progress: number;
  currentPage?: number;
}

// Singleton WebSocket connection manager
let globalSocket: Socket | null = null;
const getSocket = (url: string): Socket => {
  if (!globalSocket || !globalSocket.connected) {
    console.log('[WebSocket Manager] Creating new socket connection');
    globalSocket = io(url, {
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 300000, // 5 minutes - initial connection timeout
      transports: ['websocket', 'polling'],
      // Ping/pong configuration matching backend (effectively infinite)
      pingTimeout: 3600000, // 1 hour - must match backend
      pingInterval: 120000, // 2 minutes - must match backend
      forceNew: false,
      upgrade: true,
    });
    
    globalSocket.on('connect', () => {
      console.log('[WebSocket Manager] Connected, socket ID:', globalSocket?.id);
    });
    
    globalSocket.on('disconnect', (reason) => {
      console.log('[WebSocket Manager] Disconnected, reason:', reason);
      if (reason === 'io server disconnect' || reason === 'io client disconnect') {
        console.log('[WebSocket Manager] Manual disconnect detected');
      } else {
        console.log('[WebSocket Manager] Connection lost, will attempt to reconnect');
      }
    });
    
    globalSocket.on('connect_error', (error) => {
      console.error('[WebSocket Manager] Connection error:', error.message);
    });
    
    globalSocket.on('reconnect_attempt', (attemptNumber) => {
      console.log('[WebSocket Manager] Reconnection attempt:', attemptNumber);
    });
    
    globalSocket.on('reconnect', (attemptNumber) => {
      console.log('[WebSocket Manager] Reconnected after', attemptNumber, 'attempts');
    });
  }
  return globalSocket;
};

export default function PdfUploader({ onComplete }: PdfUploaderProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sessionId] = useState(() => Math.random().toString(36).substring(7));
  const socketRef = useRef<Socket | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const onCompleteRef = useRef(onComplete);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
  const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001';

  // Keep onCompleteRef up to date
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    // Get or create the singleton socket
    console.log('[PdfUploader] Setting up listeners for session:', sessionId);
    const socket = getSocket(WS_URL);
    socketRef.current = socket;

    // Define event handlers
    const handleProgress = (data: ProgressData) => {
      console.log('[PdfUploader] Progress received:', data);
      setProgress(data.progress);
      setProgressMessage(data.message);
    };

    const handleComplete = (data: { resultId: string }) => {
      console.log('[PdfUploader] Complete received:', data);
      setProgress(100);
      setProgressMessage('Processing complete!');
      setIsUploading(false);
      setTimeout(() => {
        onCompleteRef.current(data.resultId);
      }, 500);
    };

    const handleError = (data: { error: string }) => {
      console.log('[PdfUploader] Error received:', data);
      setError(data.error);
      setIsUploading(false);
      setProgress(0);
    };

    // Register listeners
    socket.on(`progress-${sessionId}`, handleProgress);
    socket.on(`complete-${sessionId}`, handleComplete);
    socket.on(`error-${sessionId}`, handleError);

    return () => {
      // Clean up listeners but DON'T disconnect the socket
      console.log('[PdfUploader] Removing listeners for session:', sessionId);
      socket.off(`progress-${sessionId}`, handleProgress);
      socket.off(`complete-${sessionId}`, handleComplete);
      socket.off(`error-${sessionId}`, handleError);
    };
  }, [sessionId, WS_URL]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        setError('Please select a PDF file');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError('File size must be less than 10MB');
        return;
      }
      setSelectedFile(file);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setProgress(0);
    setProgressMessage('Uploading PDF...');
    setError(null);

    try {
      console.log('[PdfUploader] Starting upload for session:', sessionId);
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await axios.post(
        `${API_URL}/api/upload?sessionId=${sessionId}`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      console.log('[PdfUploader] Upload response:', response.data);
      setProgressMessage('Processing started...');
    } catch (err: any) {
      console.error('[PdfUploader] Upload error:', err);
      setError(err.response?.data?.message || 'Upload failed. Please try again.');
      setIsUploading(false);
      setProgress(0);
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
      setSelectedFile(file);
      setError(null);
    } else {
      setError('Please drop a PDF file');
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom sx={{ color: 'primary.main', fontWeight: 600 }}>
        Upload PDF File
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Select a PDF file containing QR codes for processing
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Box
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        sx={{
          border: '2px dashed',
          borderColor: selectedFile ? 'primary.main' : 'grey.300',
          borderRadius: 2,
          p: 4,
          textAlign: 'center',
          backgroundColor: selectedFile ? 'primary.50' : 'grey.50',
          cursor: 'pointer',
          transition: 'all 0.3s ease',
          '&:hover': {
            borderColor: 'primary.main',
            backgroundColor: 'primary.50',
          },
        }}
        onClick={() => !isUploading && fileInputRef.current?.click()}
      >
        <input
          type="file"
          accept="application/pdf"
          onChange={handleFileSelect}
          ref={fileInputRef}
          style={{ display: 'none' }}
          disabled={isUploading}
        />

        {selectedFile ? (
          <Stack spacing={2} alignItems="center">
            <InsertDriveFileIcon sx={{ fontSize: 60, color: 'primary.main' }} />
            <Typography variant="h6">{selectedFile.name}</Typography>
            <Chip
              label={`${(selectedFile.size / 1024).toFixed(2)} KB`}
              color="primary"
              size="small"
            />
          </Stack>
        ) : (
          <Stack spacing={2} alignItems="center">
            <CloudUploadIcon sx={{ fontSize: 60, color: 'grey.400' }} />
            <Typography variant="h6" color="text.secondary">
              Drop your PDF here or click to browse
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Maximum file size: 10MB
            </Typography>
          </Stack>
        )}
      </Box>

      {isUploading && (
        <Box sx={{ mt: 3 }}>
          <Stack spacing={1}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                {progressMessage}
              </Typography>
              <Typography variant="body2" fontWeight="bold" color="primary">
                {Math.round(progress)}%
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{
                height: 8,
                borderRadius: 4,
                backgroundColor: 'grey.200',
              }}
            />
          </Stack>
        </Box>
      )}

      <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
        <Button
          variant="contained"
          size="large"
          fullWidth
          onClick={handleUpload}
          disabled={!selectedFile || isUploading}
          startIcon={<CloudUploadIcon />}
        >
          {isUploading ? 'Processing...' : 'Process PDF'}
        </Button>
        {selectedFile && !isUploading && (
          <Button
            variant="outlined"
            size="large"
            onClick={() => {
              setSelectedFile(null);
              setError(null);
            }}
          >
            Clear
          </Button>
        )}
      </Box>
    </Box>
  );
}
