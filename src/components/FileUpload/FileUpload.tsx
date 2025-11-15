import React, { useState, useRef } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Button,
  Stack,
  Box,
  LinearProgress,
  Chip,
  Alert,
  Fade,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DescriptionIcon from '@mui/icons-material/Description';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';

const DropZone = styled(Card)(({ theme }) => ({
  border: `2px dashed rgba(6, 182, 212, 0.3)`,
  borderRadius: 16,
  background: 'rgba(251, 254, 255, 0.8)',
  backdropFilter: 'blur(10px)',
  transition: 'all 0.3s ease',
  cursor: 'pointer',
  '&:hover': {
    borderColor: theme.palette.primary.main,
    background: 'rgba(6, 182, 212, 0.05)',
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(6, 182, 212, 0.15)',
  },
  '&.dragover': {
    borderColor: theme.palette.primary.main,
    background: 'rgba(6, 182, 212, 0.1)',
    transform: 'scale(1.02)',
  },
}));

const UploadIcon = styled(CloudUploadIcon)(({ theme }) => ({
  fontSize: 48,
  color: theme.palette.primary.main,
  marginBottom: theme.spacing(2),
  transition: 'all 0.3s ease',
}));

const FileCard = styled(Card)(({ theme }) => ({
  background: 'rgba(255, 255, 255, 0.9)',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(238, 246, 251, 0.5)',
  borderRadius: 12,
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(0, 0, 0, 0.1)',
    borderColor: theme.palette.primary.main,
  },
}));

const AnimatedProgress = styled(LinearProgress)(({ theme }) => ({
  borderRadius: 4,
  height: 8,
  backgroundColor: 'rgba(6, 182, 212, 0.1)',
  '& .MuiLinearProgress-bar': {
    background: `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
    borderRadius: 4,
  },
}));

interface FileMetadata {
  file_id: string;
  filename: string;
  pages: number;
  uploaded_at: string;
}

interface FileUploadProps {
  onFileUpload: (file: File) => Promise<void>;
  uploadedFiles: FileMetadata[];
  onFileSelect: (file: FileMetadata) => void;
  onFileDelete: (fileId: string) => void;
  isUploading: boolean;
  uploadProgress: number;
  error: string | null;
}

const FileUpload: React.FC<FileUploadProps> = ({
  onFileUpload,
  uploadedFiles,
  onFileSelect,
  onFileDelete,
  isUploading,
  uploadProgress,
  error,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file) return;
    
    // Validate file type
    const allowedTypes = ['.pdf', '.txt'];
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    
    if (!allowedTypes.includes(fileExtension)) {
      return;
    }

    try {
      await onFileUpload(file);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Stack spacing={3}>
      <DropZone
        className={isDragOver ? 'dragover' : ''}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleFileSelect}
      >
        <CardContent sx={{ textAlign: 'center', py: 4 }}>
          <UploadIcon />
          <Typography variant="h6" gutterBottom>
            Upload textbook (PDF / TXT)
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Drag and drop your file here, or click to browse
          </Typography>
          <Stack direction="row" spacing={1} justifyContent="center">
            <Chip label="PDF" size="small" color="primary" variant="outlined" />
            <Chip label="TXT" size="small" color="primary" variant="outlined" />
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            Max file size: 20MB
          </Typography>
        </CardContent>
      </DropZone>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.txt"
        onChange={handleFileInputChange}
        style={{ display: 'none' }}
      />

      {isUploading && (
        <Fade in={isUploading}>
          <Box>
            <Typography variant="body2" gutterBottom>
              Uploading and processing...
            </Typography>
            <AnimatedProgress variant="determinate" value={uploadProgress} />
          </Box>
        </Fade>
      )}

      {error && (
        <Fade in={!!error}>
          <Alert severity="error" sx={{ borderRadius: 2 }}>
            {error}
          </Alert>
        </Fade>
      )}

      {uploadedFiles.length > 0 && (
        <Box>
          <Typography variant="h6" gutterBottom>
            Uploaded Files
          </Typography>
          <List>
            {uploadedFiles.map((file) => (
              <ListItem key={file.file_id} sx={{ px: 0 }}>
                <FileCard sx={{ width: '100%' }}>
                  <CardContent sx={{ py: 2 }}>
                    <Stack direction="row" alignItems="center" spacing={2}>
                      <DescriptionIcon color="primary" />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle2" noWrap>
                          {file.filename}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {file.pages} pages • {formatDate(file.uploaded_at)}
                        </Typography>
                      </Box>
                      <Stack direction="row" spacing={1}>
                        <IconButton
                          size="small"
                          onClick={() => onFileSelect(file)}
                          color="primary"
                        >
                          <VisibilityIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => onFileDelete(file.file_id)}
                          color="error"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Stack>
                    </Stack>
                  </CardContent>
                </FileCard>
              </ListItem>
            ))}
          </List>
        </Box>
      )}
    </Stack>
  );
};

export default FileUpload;