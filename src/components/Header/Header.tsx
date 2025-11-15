import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Stack,
  Select,
  MenuItem,
  TextField,
  Button,
  Box,
  FormControl,
  InputLabel,
  IconButton,
  Tooltip
} from '@mui/material';
import { styled } from '@mui/material/styles';
import SchoolIcon from '@mui/icons-material/School';
import KeyIcon from '@mui/icons-material/Key';
import Brightness4Icon from '@mui/icons-material/Brightness4';
import Brightness7Icon from '@mui/icons-material/Brightness7';

const GlassmorphicAppBar = styled(AppBar)(({ theme }) => ({
  background: 'rgba(255, 255, 255, 0.8)',
  backdropFilter: 'blur(20px)',
  borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
  color: theme.palette.text.primary,
}));

const LogoContainer = styled(Stack)(({ theme }) => ({
  alignItems: 'center',
  cursor: 'pointer',
  transition: 'transform 0.3s ease',
  '&:hover': {
    transform: 'scale(1.05)',
  },
}));

const LogoIcon = styled(Box)(({ theme }) => ({
  width: 48,
  height: 48,
  borderRadius: 12,
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'white',
  fontWeight: 700,
  fontSize: '1.2rem',
  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.12)',
  transition: 'all 0.3s ease',
}));

const GradientText = styled(Typography)(({ theme }) => ({
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  fontWeight: 700,
}));

const ModernSelect = styled(Select)(({ theme }) => ({
  minWidth: 120,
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

const AnimatedButton = styled(Button)(({ theme }) => ({
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  color: 'white',
  fontWeight: 600,
  borderRadius: 12,
  padding: '10px 20px',
  boxShadow: '0 4px 15px rgba(6, 182, 212, 0.3)',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(6, 182, 212, 0.4)',
  },
}));

interface HeaderProps {
  selectedClass: string;
  selectedSubject: string;
  apiKey: string;
  onClassChange: (className: string) => void;
  onSubjectChange: (subject: string) => void;
  onApiKeyChange: (key: string) => void;
  onSetApiKey: () => void;
  onThemeToggle: () => void;
  isDarkMode: boolean;
  availableClasses: string[];
  availableSubjects: string[];
}

const Header: React.FC<HeaderProps> = ({
  selectedClass,
  selectedSubject,
  apiKey,
  onClassChange,
  onSubjectChange,
  onApiKeyChange,
  onSetApiKey,
  onThemeToggle,
  isDarkMode,
  availableClasses,
  availableSubjects,
}) => {
  return (
    <GlassmorphicAppBar position="sticky" elevation={0}>
      <Toolbar sx={{ justifyContent: 'space-between', py: 1 }}>
        <LogoContainer direction="row" spacing={2}>
          <LogoIcon>
            <SchoolIcon />
          </LogoIcon>
          <Box>
            <GradientText variant="h6">
              Gemini CBSE Classroom
            </GradientText>
            <Typography variant="caption" color="text.secondary">
              Deep, contextual textbook explanations for Classes 1–12
            </Typography>
          </Box>
        </LogoContainer>

        <Stack direction="row" spacing={2} alignItems="center">
          <FormControl size="small">
            <InputLabel>Class</InputLabel>
            <ModernSelect
              value={selectedClass}
              label="Class"
              onChange={(e) => onClassChange(e.target.value)}
            >
              {availableClasses.map((className) => (
                <MenuItem key={className} value={className}>
                  {className}
                </MenuItem>
              ))}
            </ModernSelect>
          </FormControl>

          <FormControl size="small">
            <InputLabel>Subject</InputLabel>
            <ModernSelect
              value={selectedSubject}
              label="Subject"
              onChange={(e) => onSubjectChange(e.target.value)}
            >
              {availableSubjects.map((subject) => (
                <MenuItem key={subject} value={subject}>
                  {subject}
                </MenuItem>
              ))}
            </ModernSelect>
          </FormControl>

          <ModernTextField
            size="small"
            placeholder="Optional Gemini API Key"
            value={apiKey}
            onChange={(e) => onApiKeyChange(e.target.value)}
            type="password"
            sx={{ width: 250 }}
            InputProps={{
              startAdornment: <KeyIcon sx={{ mr: 1, color: 'text.secondary' }} />,
            }}
          />

          <AnimatedButton onClick={onSetApiKey} size="small">
            Use Key
          </AnimatedButton>

          <Tooltip title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
            <IconButton onClick={onThemeToggle} color="inherit">
              {isDarkMode ? <Brightness7Icon /> : <Brightness4Icon />}
            </IconButton>
          </Tooltip>
        </Stack>
      </Toolbar>
    </GlassmorphicAppBar>
  );
};

export default Header;