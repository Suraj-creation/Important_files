import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Stack,
  Box,
  Fade,
  Alert,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import CenterFocusStrongIcon from '@mui/icons-material/CenterFocusStrong';
import TextFieldsIcon from '@mui/icons-material/TextFields';
import PDFRenderer from './PDFRenderer';
import PDFToolbar from './PDFToolbar';
import { GradientButton, LoadingSpinner } from '../common';

const ViewerContainer = styled(Card)(({ theme }) => ({
  background: 'rgba(255, 255, 255, 0.95)',
  backdropFilter: 'blur(20px)',
  border: '1px solid rgba(238, 246, 251, 0.5)',
  borderRadius: 16,
  overflow: 'hidden',
  transition: 'all 0.3s ease',
  position: 'relative',
}));

const FullscreenContainer = styled(Box)(({ theme }) => ({
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 9999,
  background: '#ffffff',
  display: 'flex',
  flexDirection: 'column',
}));

const SelectionIndicator = styled(Box)(({ theme }) => ({
  position: 'absolute',
  top: 16,
  right: 16,
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  color: 'white',
  padding: theme.spacing(0.75, 1.5),
  borderRadius: 20,
  fontSize: '0.75rem',
  fontWeight: 500,
  zIndex: 1000,
  animation: 'slideIn 0.3s ease',
  boxShadow: '0 4px 12px rgba(6, 182, 212, 0.3)',
  '@keyframes slideIn': {
    from: { opacity: 0, transform: 'translateX(20px)' },
    to: { opacity: 1, transform: 'translateX(0)' },
  },
}));

const TextFallback = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  background: 'rgba(248, 250, 252, 0.5)',
  borderRadius: 12,
  border: '1px solid rgba(226, 232, 240, 0.3)',
  lineHeight: 1.6,
  whiteSpace: 'pre-wrap',
  fontFamily: 'inherit',
  minHeight: 300,
  '&::selection': {
    backgroundColor: '#ffeb3b',
  },
  '& *::selection': {
    backgroundColor: '#ffeb3b',
  },
}));

interface FileMetadata {
  file_id: string;
  filename: string;
  pages: number;
  uploaded_at: string;
}

interface PDFViewerProps {
  currentFile: FileMetadata | null;
  currentPage: number;
  totalPages: number;
  pageText: string;
  selectedText: string;
  sessionId?: string;
  onPageChange: (page: number) => void;
  onTextSelection: (text: string) => void;
  onExpandSelection: () => void;
  isLoading: boolean;
  error: string | null;
}

const PDFViewer: React.FC<PDFViewerProps> = ({
  currentFile,
  currentPage,
  totalPages,
  pageText,
  selectedText,
  sessionId,
  onPageChange,
  onTextSelection,
  onExpandSelection,
  isLoading,
  error,
}) => {
  const [scale, setScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSelectionIndicator, setShowSelectionIndicator] = useState(false);
  const [isRenderingPage, setIsRenderingPage] = useState(false);

  useEffect(() => {
    if (selectedText) {
      setShowSelectionIndicator(true);
      const timer = setTimeout(() => setShowSelectionIndicator(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [selectedText]);

  // Handle fullscreen mode
  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };

    if (isFullscreen) {
      document.addEventListener('keydown', handleEscapeKey);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.removeEventListener('keydown', handleEscapeKey);
      document.body.style.overflow = 'unset';
    };
  }, [isFullscreen]);

  const handleToggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const handleSearchNext = () => {
    // TODO: Implement search functionality
    console.log('Search next:', searchQuery);
  };

  const handleSearchPrev = () => {
    // TODO: Implement search functionality
    console.log('Search prev:', searchQuery);
  };

  const handlePageRenderComplete = () => {
    setIsRenderingPage(false);
  };

  const handleTextSelection = (text: string) => {
    onTextSelection(text);
  };

  if (!currentFile) {
    return (
      <ViewerContainer>
        <CardContent sx={{ textAlign: 'center', py: 8 }}>
          <TextFieldsIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No file selected
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Upload a textbook to start exploring with AI-powered explanations
          </Typography>
        </CardContent>
      </ViewerContainer>
    );
  }

  const isPDF = currentFile.filename.toLowerCase().endsWith('.pdf');

  const ViewerContent = () => (
    <>
      <PDFToolbar
        currentFile={currentFile}
        currentPage={currentPage}
        totalPages={totalPages}
        scale={scale}
        isFullscreen={isFullscreen}
        searchQuery={searchQuery}
        onPageChange={onPageChange}
        onScaleChange={setScale}
        onToggleFullscreen={handleToggleFullscreen}
        onSearchChange={setSearchQuery}
        onSearchNext={handleSearchNext}
        onSearchPrev={handleSearchPrev}
      />

      <CardContent sx={{ position: 'relative', p: 2 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
            {error}
          </Alert>
        )}

        {showSelectionIndicator && selectedText && (
          <SelectionIndicator>
            Selected: "{selectedText.substring(0, 40)}..."
          </SelectionIndicator>
        )}

        {isLoading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <LoadingSpinner message="Loading document..." />
          </Box>
        )}

        {!isLoading && isPDF && (
          <PDFRenderer
            fileId={currentFile.file_id}
            pageNumber={currentPage}
            scale={scale}
            onTextSelection={handleTextSelection}
            onPageRenderComplete={handlePageRenderComplete}
            sessionId={sessionId}
          />
        )}

        {!isLoading && !isPDF && (
          <TextFallback onMouseUp={() => handleTextSelection(window.getSelection()?.toString() || '')}>
            {pageText || '[No text content available for this file type]'}
          </TextFallback>
        )}

        {selectedText && (
          <Fade in={!!selectedText}>
            <Stack direction="row" justifyContent="center" sx={{ mt: 3 }}>
              <GradientButton
                onClick={onExpandSelection}
                startIcon={<CenterFocusStrongIcon />}
                size="large"
                aria-label="Expand selection with AI"
                title="Expand selection with AI"
              >
                Expand Selection with AI
              </GradientButton>
            </Stack>
          </Fade>
        )}
      </CardContent>
    </>
  );

  if (isFullscreen) {
    return (
      <FullscreenContainer>
        <ViewerContent />
      </FullscreenContainer>
    );
  }

  return (
    <ViewerContainer>
      <ViewerContent />
    </ViewerContainer>
  );
};

export default PDFViewer;