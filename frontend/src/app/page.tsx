'use client';

import { Container, Box, Typography, Paper } from '@mui/material';
import PdfUploader from '@/components/PdfUploader';
import ResultsDisplay from '@/components/ResultsDisplay';
import { useState } from 'react';

export default function Home() {
  const [resultId, setResultId] = useState<string | null>(null);
  const [showResults, setShowResults] = useState(false);

  const handleProcessingComplete = (id: string) => {
    setResultId(id);
    setShowResults(true);
  };

  const handleNewUpload = () => {
    setResultId(null);
    setShowResults(false);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Typography
          variant="h3"
          component="h1"
          sx={{
            color: 'white',
            fontWeight: 'bold',
            mb: 2,
            textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
          }}
        >
          📄 PDF QR Code Processor
        </Typography>
        <Typography
          variant="h6"
          sx={{
            color: 'rgba(255,255,255,0.9)',
            mb: 4,
          }}
        >
          Upload your PDF and extract QR codes with real-time progress tracking
        </Typography>
      </Box>

      <Paper
        elevation={10}
        sx={{
          p: 4,
          borderRadius: 3,
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
        }}
      >
        {!showResults ? (
          <PdfUploader onComplete={handleProcessingComplete} />
        ) : (
          <ResultsDisplay resultId={resultId} onNewUpload={handleNewUpload} />
        )}
      </Paper>

      <Box sx={{ textAlign: 'center', mt: 4 }}>
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)' }}>
          Powered by Next.js, NestJS, and MongoDB
        </Typography>
      </Box>
    </Container>
  );
}
