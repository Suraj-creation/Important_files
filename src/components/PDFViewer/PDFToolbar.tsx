import React from 'react';
import {
  Toolbar,
  Stack,
  Typography,
  IconButton,
  TextField,
  Tooltip,
  Chip,
  Box,
  Divider,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import CenterFocusStrongIcon from '@mui/icons-material/CenterFocusStrong';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import FullscreenExitIcon from '@mui/icons-material/FullscreenExit';
import SearchIcon from '@mui/icons-material/Search';

const ModernToolbar = styled(Toolbar)(({ theme }) => ({
  background: 'rgba(248, 250, 252, 0.95)',
  backdropFilter: 'blur(20px)',
  borderBottom: '1px solid rgba(226, 232, 240, 0.3)',
  minHeight: '64px !important',
  padding: theme.spacing(0, 2),
  gap: theme.spacing(1),
}));

const PageInput = styled(TextField)(({ theme }) => ({
  '& .MuiInputBase-input': {
    textAlign: 'center',
    width: 60,
    padding: theme.spacing(0.75, 1),
    fontSize: '0.875rem',
  },
  '& .MuiOutlinedInput-root': {
    borderRadius: 8,
    '& fieldset': {
      borderColor: 'rgba(6, 182, 212, 0.2)',
    },
    '&:hover fieldset': {
      borderColor: theme.palette.primary.main,
    },
    '&.Mui-focused fieldset': {
      borderColor: theme.palette.primary.main,
      boxShadow: `0 0 0 3px rgba(6, 182, 212, 0.2)`,
    },
  },
}));

const SearchInput = styled(TextField)(({ theme }) => ({
  '& .MuiInputBase-input': {
    padding: theme.spacing(0.75, 1),
    fontSize: '0.875rem',
  },
  '& .MuiOutlinedInput-root': {
    borderRadius: 20,
    '& fieldset': {
      borderColor: 'rgba(6, 182, 212, 0.2)',
    },
    '&:hover fieldset': {
      borderColor: theme.palette.primary.main,
    },
    '&.Mui-focused fieldset': {
      borderColor: theme.palette.primary.main,
      boxShadow: `0 0 0 3px rgba(6, 182, 212, 0.2)`,
    },
  },
}));

const StyledIconButton = styled(IconButton)(({ theme }) => ({
  borderRadius: 8,
  transition: 'all 0.2s ease',
  '&:hover': {
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    transform: 'translateY(-1px)',
  },
  '&:disabled': {
    opacity: 0.5,
  },
}));

interface FileMetadata {
  file_id: string;
  filename: string;
  pages: number;
  uploaded_at: string;
}

interface PDFToolbarProps {
  currentFile: FileMetadata | null;
  currentPage: number;
  totalPages: number;
  scale: number;
  isFullscreen: boolean;
  searchQuery: string;
  onPageChange: (page: number) => void;
  onScaleChange: (scale: number) => void;
  onToggleFullscreen: () => void;
  onSearchChange: (query: string) => void;
  onSearchNext: () => void;
  onSearchPrev: () => void;
}

const PDFToolbar: React.FC<PDFToolbarProps> = ({
  currentFile,
  currentPage,
  totalPages,
  scale,
  isFullscreen,
  searchQuery,
  onPageChange,
  onScaleChange,
  onToggleFullscreen,
  onSearchChange,
  onSearchNext,
  onSearchPrev,
}) => {
  const [pageInput, setPageInput] = React.useState(currentPage.toString());

  React.useEffect(() => {
    setPageInput(currentPage.toString());
  }, [currentPage]);

  const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPageInput(e.target.value);
  };

  const handlePageInputSubmit = () => {
    const page = parseInt(pageInput, 10);
    if (page >= 1 && page <= totalPages) {
      onPageChange(page);
    } else {
      setPageInput(currentPage.toString());
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  const handleZoomIn = () => {
    onScaleChange(Math.min(scale + 0.25, 3));
  };

  const handleZoomOut = () => {
    onScaleChange(Math.max(scale - 0.25, 0.5));
  };

  const handleResetZoom = () => {
    onScaleChange(1);
  };

  if (!currentFile) {
    return null;
  }

  return (
    <ModernToolbar>
      {/* File Info */}
      <Stack direction="row" alignItems="center" spacing={2} sx={{ flex: 1 }}>
        <Typography variant="subtitle2" noWrap sx={{ fontWeight: 600 }}>
          {currentFile.filename}
        </Typography>
        <Chip 
          label={`${totalPages} pages`} 
          size="small" 
          color="primary" 
          variant="outlined"
          sx={{ borderRadius: 2 }}
        />
      </Stack>

      {/* Search */}
      <Stack direction="row" alignItems="center" spacing={1}>
        <SearchInput
          size="small"
          placeholder="Search in PDF..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          InputProps={{
            startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1 }} />,
          }}
          sx={{ width: 200 }}
        />
        {searchQuery && (
          <>
            <Tooltip title="Previous match">
              <StyledIconButton size="small" onClick={onSearchPrev}>
                <NavigateBeforeIcon />
              </StyledIconButton>
            </Tooltip>
            <Tooltip title="Next match">
              <StyledIconButton size="small" onClick={onSearchNext}>
                <NavigateNextIcon />
              </StyledIconButton>
            </Tooltip>
          </>
        )}
      </Stack>

      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

      {/* Page Navigation */}
      <Stack direction="row" alignItems="center" spacing={1}>
        <Tooltip title="Previous page">
          <StyledIconButton 
            onClick={handlePrevPage} 
            disabled={currentPage <= 1}
            size="small"
          >
            <NavigateBeforeIcon />
          </StyledIconButton>
        </Tooltip>

        <PageInput
          size="small"
          value={pageInput}
          onChange={handlePageInputChange}
          onBlur={handlePageInputSubmit}
          onKeyPress={(e) => e.key === 'Enter' && handlePageInputSubmit()}
        />

        <Typography variant="body2" color="text.secondary" sx={{ minWidth: 'fit-content' }}>
          of {totalPages}
        </Typography>

        <Tooltip title="Next page">
          <StyledIconButton 
            onClick={handleNextPage} 
            disabled={currentPage >= totalPages}
            size="small"
          >
            <NavigateNextIcon />
          </StyledIconButton>
        </Tooltip>
      </Stack>

      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

      {/* Zoom Controls */}
      <Stack direction="row" alignItems="center" spacing={1}>
        <Tooltip title="Zoom out">
          <StyledIconButton 
            onClick={handleZoomOut} 
            disabled={scale <= 0.5}
            size="small"
          >
            <ZoomOutIcon />
          </StyledIconButton>
        </Tooltip>

        <Box sx={{ minWidth: 60, textAlign: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            {Math.round(scale * 100)}%
          </Typography>
        </Box>

        <Tooltip title="Zoom in">
          <StyledIconButton 
            onClick={handleZoomIn} 
            disabled={scale >= 3}
            size="small"
          >
            <ZoomInIcon />
          </StyledIconButton>
        </Tooltip>

        <Tooltip title="Reset zoom">
          <StyledIconButton onClick={handleResetZoom} size="small">
            <CenterFocusStrongIcon />
          </StyledIconButton>
        </Tooltip>
      </Stack>

      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

      {/* Fullscreen Toggle */}
      <Tooltip title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}>
        <StyledIconButton onClick={onToggleFullscreen} size="small">
          {isFullscreen ? <FullscreenExitIcon /> : <FullscreenIcon />}
        </StyledIconButton>
      </Tooltip>
    </ModernToolbar>
  );
};

export default PDFToolbar;