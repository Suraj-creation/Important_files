import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Stack,
  Select,
  MenuItem,
  TextField,
  FormControl,
  InputLabel,
  Box,
  Fade,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import SchoolIcon from '@mui/icons-material/School';
import KeyIcon from '@mui/icons-material/Key';
import { GradientButton, GlassCard, AnimatedIcon } from '../common';

const StyledDialog = styled(Dialog)(({ theme }) => ({
  '& .MuiDialog-paper': {
    borderRadius: 20,
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    boxShadow: '0 25px 50px rgba(0, 0, 0, 0.15)',
    maxWidth: 600,
    width: '100%',
    margin: 16,
  },
}));

const LogoContainer = styled(Box)(({ theme }) => ({
  width: 80,
  height: 80,
  borderRadius: 20,
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'white',
  fontSize: '2rem',
  fontWeight: 700,
  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.12)',
  margin: '0 auto',
  marginBottom: theme.spacing(3),
}));

const GradientText = styled(Typography)(({ theme }) => ({
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  fontWeight: 700,
  textAlign: 'center',
}));

const ModernSelect = styled(Select)(({ theme }) => ({
  '& .MuiOutlinedInput-notchedOutline': {
    borderColor: 'rgba(6, 182, 212, 0.2)',
    transition: 'all 0.3s ease',
  },
  '&:hover .MuiOutlinedInput-notchedOutline': {
    borderColor: theme.palette.primary.main,
  },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: theme.palette.primary.main,
    boxShadow: `0 0 0 3px rgba(6, 182, 212, 0.2)`,
  },
}));

const ModernTextField = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    '& fieldset': {
      borderColor: 'rgba(6, 182, 212, 0.2)',
      transition: 'all 0.3s ease',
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

interface OnboardingModalProps {
  open: boolean;
  onClose: (data: {
    selectedClass: string;
    selectedSubject: string;
    apiKey: string;
  }) => void;
  availableClasses: readonly string[];
  availableSubjects: readonly string[];
  fallbackApiKey: string;
}

const OnboardingModal: React.FC<OnboardingModalProps> = ({
  open,
  onClose,
  availableClasses,
  availableSubjects,
  fallbackApiKey,
}) => {
  const [selectedClass, setSelectedClass] = useState('Class 6');
  const [selectedSubject, setSelectedSubject] = useState('Science');
  const [apiKey, setApiKey] = useState('');

  const handleStart = () => {
    onClose({
      selectedClass,
      selectedSubject,
      apiKey,
    });
  };

  const maskApiKey = (key: string) => {
    if (!key) return '';
    if (key.length <= 8) return key.slice(0, 2) + '***';
    return key.slice(0, 4) + '***' + key.slice(-4);
  };

  return (
    <StyledDialog
      open={open}
      onClose={() => {}}
      disableEscapeKeyDown
      maxWidth="sm"
      fullWidth
    >
      <DialogContent sx={{ p: 4, textAlign: 'center' }}>
        <Fade in={open} timeout={600}>
          <Box>
            <AnimatedIcon animation="pulse">
              <LogoContainer>
                <SchoolIcon fontSize="inherit" />
              </LogoContainer>
            </AnimatedIcon>

            <GradientText variant="h4" gutterBottom>
              Welcome to Gemini CBSE Classroom
            </GradientText>

            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
              Choose your class and subject to get started with AI-powered learning
            </Typography>

            <Stack spacing={3}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <FormControl fullWidth>
                  <InputLabel>Class</InputLabel>
                  <ModernSelect
                    value={selectedClass}
                    label="Class"
                    onChange={(e) => setSelectedClass(e.target.value)}
                  >
                    {availableClasses.map((className) => (
                      <MenuItem key={className} value={className}>
                        {className}
                      </MenuItem>
                    ))}
                  </ModernSelect>
                </FormControl>

                <FormControl fullWidth>
                  <InputLabel>Subject</InputLabel>
                  <ModernSelect
                    value={selectedSubject}
                    label="Subject"
                    onChange={(e) => setSelectedSubject(e.target.value)}
                  >
                    {availableSubjects.map((subject) => (
                      <MenuItem key={subject} value={subject}>
                        {subject}
                      </MenuItem>
                    ))}
                  </ModernSelect>
                </FormControl>
              </Stack>

              <ModernTextField
                fullWidth
                placeholder="Optional Gemini API Key"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                type="password"
                InputProps={{
                  startAdornment: <KeyIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                }}
                helperText={
                  <Typography variant="caption" color="text.secondary">
                    Leave empty to use fallback key: <strong>{maskApiKey(fallbackApiKey)}</strong>
                  </Typography>
                }
              />
            </Stack>
          </Box>
        </Fade>
      </DialogContent>

      <DialogActions sx={{ p: 3, pt: 0 }}>
        <GradientButton
          onClick={handleStart}
          size="large"
          fullWidth
          sx={{ py: 1.5, fontSize: '1.1rem' }}
        >
          Start Learning
        </GradientButton>
      </DialogActions>
    </StyledDialog>
  );
};

export default OnboardingModal;