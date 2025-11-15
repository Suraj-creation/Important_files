import React, { useRef, useEffect, useState } from 'react';
import { Box, CircularProgress, Alert } from '@mui/material';
import { styled } from '@mui/material/styles';
import * as pdfjs from 'pdfjs-dist';
// Use the worker that matches the installed pdfjs-dist version via Vite URL import
// This avoids API/worker version mismatch errors
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url';
// @ts-ignore
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

const PDFContainer = styled(Box)(({ theme }) => ({
  position: 'relative',
  width: '100%',
  minHeight: 400,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  background: '#f8fafc',
  borderRadius: 12,
  overflow: 'hidden',
}));

const PDFCanvas = styled('canvas')(({ theme }) => ({
  maxWidth: '100%',
  height: 'auto',
  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
  borderRadius: 8,
  cursor: 'text',
  transition: 'all 0.3s ease',
  '&:hover': {
    boxShadow: '0 8px 30px rgba(0, 0, 0, 0.15)',
  },
}));

const TextLayerOverlay = styled('div')(({ theme }) => ({
  position: 'absolute',
  left: 0,
  top: 0,
  right: 0,
  bottom: 0,
  overflow: 'hidden',
  // Keep fully opaque so selection works reliably
  lineHeight: 1.0,
  '& > span': {
    color: 'transparent',
    position: 'absolute',
    whiteSpace: 'pre',
    cursor: 'text',
    transformOrigin: '0% 0%',
  },
  '& ::selection': {
    backgroundColor: '#ffeb3b',
    color: 'rgba(0, 0, 0, 0.87)',
  },
}));

const LoadingContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 300,
  gap: theme.spacing(2),
}));

interface PDFRendererProps {
  fileId: string;
  pageNumber: number;
  scale: number;
  onTextSelection: (text: string) => void;
  onPageRenderComplete?: () => void;
  sessionId?: string;
}

const PDFRenderer: React.FC<PDFRendererProps> = ({
  fileId,
  pageNumber,
  scale,
  onTextSelection,
  onPageRenderComplete,
  sessionId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const pdfDocRef = useRef<any>(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);

  // Load PDF document (do not re-fetch while selecting; only when fileId/sessionId changes)
  useEffect(() => {
    let isCancelled = false;
    
    const loadPDF = async () => {
      if (!fileId) return;
      
      setIsLoading(true);
      setError(null);
      
      try {
        const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : '';
        const response = await fetch(`/api/file/${fileId}/pdf${qs}`);
        if (!response.ok) {
          throw new Error(`Failed to fetch PDF: ${response.status}`);
        }
        
        const arrayBuffer = await response.arrayBuffer();
        const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
        
        const pdf = await loadingTask.promise;
        
        if (!isCancelled) {
          pdfDocRef.current = pdf;
          setIsLoading(false);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Error loading PDF:', err);
          setError(err instanceof Error ? err.message : 'Failed to load PDF');
          setIsLoading(false);
        }
      }
    };

    loadPDF();
    
    return () => {
      isCancelled = true;
    };
  }, [fileId, sessionId]);

  // Render page when PDF is loaded or page/scale changes (do not rely on selection)
  useEffect(() => {
    let isCancelled = false;
    
    const renderPage = async () => {
      if (!pdfDocRef.current || !canvasRef.current || !textLayerRef.current || isLoading) {
        return;
      }

      setIsRendering(true);
      setError(null);

      try {
        const page = await pdfDocRef.current.getPage(pageNumber);
        const viewport = page.getViewport({ scale: scale * 1.5 });

        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        
        if (!context) {
          throw new Error('Could not get canvas context');
        }

        // Set canvas dimensions
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        canvas.style.width = `${viewport.width / window.devicePixelRatio}px`;
        canvas.style.height = `${viewport.height / window.devicePixelRatio}px`;

        // Clear previous content
        context.clearRect(0, 0, canvas.width, canvas.height);
        // Avoid clearing text layer mid-selection by batching after render
        textLayerRef.current.innerHTML = '';
        textLayerRef.current.style.width = `${viewport.width}px`;
        textLayerRef.current.style.height = `${viewport.height}px`;

        // Render PDF page
        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };

        await page.render(renderContext).promise;

        if (isCancelled) return;

        // Render text layer for selection
        try {
          const textContent = await page.getTextContent();
          
          if (isCancelled) return;

          // Use PDF.js built-in text layer rendering
          await (pdfjs as any).renderTextLayer({
            textContent,
            container: textLayerRef.current,
            viewport,
            textDivs: [],
          });
        } catch (textErr) {
          console.warn('Text layer rendering failed:', textErr);
          // Continue without text layer if it fails
        }

        if (!isCancelled) {
          setIsRendering(false);
          onPageRenderComplete?.();
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Error rendering page:', err);
          setError(err instanceof Error ? err.message : 'Failed to render page');
          setIsRendering(false);
        }
      }
    };

    renderPage();
    
    return () => {
      isCancelled = true;
    };
  }, [pageNumber, scale, isLoading, onPageRenderComplete]);

  // Handle text selection
  useEffect(() => {
    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;
      const text = sel.toString().trim();
      if (!text) return;
      // Ensure selection is within our text layer to avoid picking other UI text
      const container = textLayerRef.current;
      const anchorNode = sel.anchorNode as Node | null;
      const focusNode = sel.focusNode as Node | null;
      if (!container) return;
      if ((anchorNode && container.contains(anchorNode)) || (focusNode && container.contains(focusNode))) {
        onTextSelection(text);
      }
    };

    document.addEventListener('selectionchange', handleSelectionChange);
    return () => document.removeEventListener('selectionchange', handleSelectionChange);
  }, [onTextSelection]);

  if (isLoading) {
    return (
      <PDFContainer>
        <LoadingContainer>
          <CircularProgress size={40} />
          <Box sx={{ textAlign: 'center', color: 'text.secondary' }}>
            Loading PDF...
          </Box>
        </LoadingContainer>
      </PDFContainer>
    );
  }

  if (error) {
    return (
      <PDFContainer>
        <Alert severity="error" sx={{ m: 2 }}>
          Error loading PDF: {error}
        </Alert>
      </PDFContainer>
    );
  }

  return (
    <PDFContainer ref={containerRef}>
      {isRendering && (
        <Box
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            zIndex: 10,
            background: 'rgba(255, 255, 255, 0.9)',
            borderRadius: 1,
            p: 1,
          }}
        >
          <CircularProgress size={20} />
        </Box>
      )}
      
      <Box sx={{ position: 'relative', display: 'inline-block' }}>
        <PDFCanvas ref={canvasRef} />
        <TextLayerOverlay
          ref={textLayerRef}
          className="textLayer"
        />
      </Box>
    </PDFContainer>
  );
};

export default PDFRenderer;