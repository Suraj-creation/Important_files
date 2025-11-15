import React from 'react';
import { Alert, AlertTitle, Button, Stack, Box } from '@mui/material';
import { styled } from '@mui/material/styles';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import RefreshIcon from '@mui/icons-material/Refresh';

const StyledAlert = styled(Alert)(({ theme }) => ({
  borderRadius: 12,
  border: '1px solid rgba(239, 68, 68, 0.2)',
  background: 'rgba(254, 242, 242, 0.8)',
  backdropFilter: 'blur(10px)',
  '& .MuiAlert-icon': {
    color: theme.palette.error.main,
  },
}));

const RetryButton = styled(Button)(({ theme }) => ({
  borderRadius: 20,
  textTransform: 'none',
  fontWeight: 500,
  padding: theme.spacing(0.75, 2),
}));

interface ErrorDisplayProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryText?: string;
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
  title = 'Error',
  message,
  onRetry,
  retryText = 'Try Again',
}) => {
  return (
    <StyledAlert
      severity="error"
      icon={<ErrorOutlineIcon />}
      action={
        onRetry && (
          <RetryButton
            color="error"
            variant="outlined"
            size="small"
            onClick={onRetry}
            startIcon={<RefreshIcon />}
          >
            {retryText}
          </RetryButton>
        )
      }
    >
      <AlertTitle>{title}</AlertTitle>
      {message}
    </StyledAlert>
  );
};

export default ErrorDisplay;