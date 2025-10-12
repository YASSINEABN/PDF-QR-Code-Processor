'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Box,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Grid,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Avatar,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';
import BlockIcon from '@mui/icons-material/Block';
import QrCodeIcon from '@mui/icons-material/QrCode';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import DescriptionIcon from '@mui/icons-material/Description';
import axios from 'axios';

interface ResultsDisplayProps {
  resultId: string | null;
  onNewUpload: () => void;
}

interface QrCode {
  code: string;
  status: 'Valid' | 'Invalid' | 'Unreadable' | 'Duplicate';
  pageNumber: number;
  imageBase64: string;
  scaleUsed?: number;
  version?: string;
}

interface ProcessingResult {
  _id: string;
  fileName: string;
  totalPages: number;
  qrCodes: QrCode[];
  summary: {
    total: number;
    valid: number;
    invalid: number;
    unreadable: number;
    duplicate: number;
  };
  processingTime: number;
  uploadDate: string;
}

export default function ResultsDisplay({ resultId, onNewUpload }: ResultsDisplayProps) {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  const { data: result, isLoading, error } = useQuery({
    queryKey: ['processingResult', resultId],
    queryFn: async () => {
      const response = await axios.get<ProcessingResult>(`${API_URL}/api/results/${resultId}`);
      return response.data;
    },
    enabled: !!resultId,
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Valid':
        return 'success';
      case 'Duplicate':
        return 'warning';
      case 'Invalid':
        return 'error';
      case 'Unreadable':
        return 'default';
      default:
        return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Valid':
        return <CheckCircleIcon />;
      case 'Duplicate':
        return <WarningIcon />;
      case 'Invalid':
        return <ErrorIcon />;
      case 'Unreadable':
        return <BlockIcon />;
      default:
        return <QrCodeIcon />;
    }
  };

  if (isLoading) {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Loading results...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        <Alert severity="error" sx={{ mb: 2 }}>
          Failed to load results. Please try again.
        </Alert>
        <Button variant="outlined" onClick={onNewUpload}>
          Upload New PDF
        </Button>
      </Box>
    );
  }

  if (!result) {
    return null;
  }

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h5" sx={{ color: 'primary.main', fontWeight: 600 }}>
            Processing Results
          </Typography>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={onNewUpload}
          >
            New Upload
          </Button>
        </Box>
        
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
          <Chip
            icon={<DescriptionIcon />}
            label={result.fileName}
            color="primary"
            variant="outlined"
          />
          <Chip
            icon={<AccessTimeIcon />}
            label={`${(result.processingTime / 1000).toFixed(2)}s`}
            color="default"
            variant="outlined"
          />
        </Stack>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={6} sm={4} md={2.4}>
          <Card sx={{ textAlign: 'center', backgroundColor: 'grey.50' }}>
            <CardContent>
              <Typography variant="h4" fontWeight="bold" color="text.primary">
                {result.summary.total}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Total QR Codes
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={4} md={2.4}>
          <Card sx={{ textAlign: 'center', backgroundColor: 'success.50' }}>
            <CardContent>
              <Typography variant="h4" fontWeight="bold" color="success.main">
                {result.summary.valid}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Valid
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={4} md={2.4}>
          <Card sx={{ textAlign: 'center', backgroundColor: 'warning.50' }}>
            <CardContent>
              <Typography variant="h4" fontWeight="bold" color="warning.main">
                {result.summary.duplicate}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Duplicate
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={4} md={2.4}>
          <Card sx={{ textAlign: 'center', backgroundColor: 'error.50' }}>
            <CardContent>
              <Typography variant="h4" fontWeight="bold" color="error.main">
                {result.summary.invalid}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Invalid
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={4} md={2.4}>
          <Card sx={{ textAlign: 'center', backgroundColor: 'grey.100' }}>
            <CardContent>
              <Typography variant="h4" fontWeight="bold" color="text.secondary">
                {result.summary.unreadable}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Unreadable
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Divider sx={{ my: 3 }} />

      {/* QR Codes List */}
      <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
        Detected QR Codes ({result.qrCodes.length})
      </Typography>

      {result.qrCodes.length === 0 ? (
        <Alert severity="info" sx={{ mt: 2 }}>
          No QR codes were detected in this PDF.
        </Alert>
      ) : (
        <Grid container spacing={2} sx={{ mt: 1 }}>
          {result.qrCodes.map((qrCode, index) => (
            <Grid item xs={12} sm={6} md={4} key={index}>
              <Card
                sx={{
                  height: '100%',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: 6,
                  },
                }}
              >
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Avatar
                      sx={{
                        bgcolor: `${getStatusColor(qrCode.status)}.main`,
                        mr: 2,
                      }}
                    >
                      {getStatusIcon(qrCode.status)}
                    </Avatar>
                    <Box sx={{ flexGrow: 1 }}>
                      <Chip
                        label={qrCode.status}
                        color={getStatusColor(qrCode.status) as any}
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        Page {qrCode.pageNumber}
                      </Typography>
                    </Box>
                  </Box>

                  <Box
                    sx={{
                      mb: 2,
                      textAlign: 'center',
                      backgroundColor: 'grey.100',
                      borderRadius: 2,
                      p: 2,
                    }}
                  >
                    <img
                      src={qrCode.imageBase64}
                      alt={`QR Code ${index + 1}`}
                      style={{
                        maxWidth: '100%',
                        height: 'auto',
                        borderRadius: '8px',
                      }}
                    />
                  </Box>

                  {qrCode.code && qrCode.code !== 'N/A' && (
                    <Box
                      sx={{
                        backgroundColor: 'grey.50',
                        p: 1.5,
                        borderRadius: 1,
                        wordBreak: 'break-all',
                      }}
                    >
                      <Typography variant="caption" color="text.secondary">
                        Content:
                      </Typography>
                      <Typography variant="body2" sx={{ fontFamily: 'monospace', mt: 0.5 }}>
                        {qrCode.code}
                      </Typography>
                    </Box>
                  )}

                  {qrCode.version && (
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                      Version: {qrCode.version} | Scale: {qrCode.scaleUsed}
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
