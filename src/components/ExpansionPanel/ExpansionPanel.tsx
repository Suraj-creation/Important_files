import React, { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Stack,
  Box,
  Chip,
  Divider,
  Collapse,
  IconButton,
  Tooltip,
  Fade,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import ChatIcon from '@mui/icons-material/Chat';
import RefreshIcon from '@mui/icons-material/Refresh';
import DownloadIcon from '@mui/icons-material/Download';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { GradientButton, LoadingSpinner, ErrorDisplay, GlassCard } from '../common';
import ChatInterface from '../ChatInterface/ChatInterface';

const ExpansionCard = styled(GlassCard)(({ theme }) => ({
  height: 'fit-content',
  maxHeight: '100%',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
}));

const ExpansionHeader = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2, 3),
  borderBottom: '1px solid rgba(226, 232, 240, 0.3)',
  background: 'rgba(248, 250, 252, 0.5)',
}));

const ExpansionContent = styled(Box)(({ theme }) => ({
  padding: theme.spacing(3),
  flex: 1,
  overflow: 'auto',
  lineHeight: 1.7,
  '& h1, & h2, & h3, & h4, & h5, & h6': {
    marginTop: theme.spacing(3),
    marginBottom: theme.spacing(2),
    color: theme.palette.text.primary,
    fontWeight: 600,
  },
  '& p': {
    marginBottom: theme.spacing(2),
    color: theme.palette.text.primary,
  },
  '& ul, & ol': {
    marginBottom: theme.spacing(2),
    paddingLeft: theme.spacing(3),
    '& li': {
      marginBottom: theme.spacing(0.5),
      color: theme.palette.text.primary,
    },
  },
  '& strong': {
    fontWeight: 600,
    color: theme.palette.text.primary,
  },
  '& em': {
    fontStyle: 'italic',
    color: theme.palette.text.secondary,
  },
  '& code': {
    background: theme.palette.grey[100],
    padding: theme.spacing(0.25, 0.75),
    borderRadius: 4,
    fontFamily: 'monospace',
    fontSize: '0.9em',
  },
  '& pre': {
    background: theme.palette.grey[100],
    padding: theme.spacing(2),
    borderRadius: 8,
    overflow: 'auto',
    marginBottom: theme.spacing(2),
  },
}));

const ActionButton = styled(IconButton)(({ theme }) => ({
  borderRadius: 8,
  transition: 'all 0.3s ease',
  '&:hover': {
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    transform: 'translateY(-2px)',
  },
}));

const ExpandButton = styled(IconButton)<{ expanded: boolean }>(({ theme, expanded }) => ({
  transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
  transition: 'transform 0.3s ease',
}));

const MetaInfo = styled(Stack)(({ theme }) => ({
  padding: theme.spacing(2, 3),
  background: 'rgba(248, 250, 252, 0.3)',
  borderTop: '1px solid rgba(226, 232, 240, 0.3)',
}));

const WelcomeCard = styled(GlassCard)(({ theme }) => ({
  textAlign: 'center',
  height: 'fit-content',
}));

interface ExpansionData {
  expansion_id: string;
  expansion_text: string;
  model: string;
  tokens_used: number;
  created_at: string;
}

interface ChatMessage {
  message_id: string;
  role: 'user' | 'assistant';
  text: string;
  created_at: string;
}

interface ExpansionPanelProps {
  expansion: ExpansionData | null;
  isLoading: boolean;
  error: string | null;
  onStartChat: () => void;
  onRegenerateExpansion: () => void;
  onDownloadExpansion: () => void;
  chatMessages: ChatMessage[];
  onSendMessage: (message: string) => void;
  isChatOpen: boolean;
  isChatLoading: boolean;
}

const ExpansionPanel: React.FC<ExpansionPanelProps> = ({
  expansion,
  isLoading,
  error,
  onStartChat,
  onRegenerateExpansion,
  onDownloadExpansion,
  chatMessages,
  onSendMessage,
  isChatOpen,
  isChatLoading,
}) => {
  const [showMeta, setShowMeta] = useState(false);

  const formatExpansionText = (text: string) => {
    if (!text) return '';
    
    let html = text;
    
    // Convert markdown-style formatting to HTML
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    html = html.replace(/^### (.*$)/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gm, '<h1>$1</h1>');
    
    // Convert lists
    html = html.replace(/^- (.*$)/gm, '<li>$1</li>');
    html = html.replace(/^(\d+)\. (.*$)/gm, '<li>$2</li>');
    
    // Wrap consecutive <li> in <ul>
    html = html.replace(/(<li>.*<\/li>\n?)+/g, (match) => {
      return `<ul>${match}</ul>`;
    });
    
    // Convert paragraphs
    const paragraphs = html.split(/\n\s*\n/);
    html = paragraphs.map(p => p.trim() ? `<p>${p.trim()}</p>` : '').join('\n');
    
    return html;
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <ExpansionCard>
        <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
          <LoadingSpinner message="Generating AI explanation..." />
        </CardContent>
      </ExpansionCard>
    );
  }

  if (error) {
    return (
      <ExpansionCard>
        <CardContent sx={{ p: 3 }}>
          <ErrorDisplay
            message={error}
            onRetry={onRegenerateExpansion}
            retryText="Try Again"
          />
        </CardContent>
      </ExpansionCard>
    );
  }

  if (!expansion) {
    return (
      <WelcomeCard>
        <CardContent sx={{ p: 4 }}>
          <SmartToyIcon sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            AI-Powered Learning Assistant
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Select any text in your textbook to get detailed explanations, examples, and contextual insights powered by Gemini AI.
          </Typography>
          <Typography variant="caption" color="text.secondary">
            💡 <strong>Tip:</strong> Highlight terms, paragraphs, or concepts you want to understand better
          </Typography>
        </CardContent>
      </WelcomeCard>
    );
  }

  return (
    <ExpansionCard>
      <ExpansionHeader>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={2}>
            <SmartToyIcon color="primary" />
            <Typography variant="h6" fontWeight={600}>
              AI Explanation
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1}>
            <Tooltip title="Start chat">
              <ActionButton onClick={onStartChat} color="primary">
                <ChatIcon />
              </ActionButton>
            </Tooltip>
            <Tooltip title="Regenerate">
              <ActionButton onClick={onRegenerateExpansion}>
                <RefreshIcon />
              </ActionButton>
            </Tooltip>
            <Tooltip title="Download">
              <ActionButton onClick={onDownloadExpansion}>
                <DownloadIcon />
              </ActionButton>
            </Tooltip>
            <Tooltip title={showMeta ? "Hide details" : "Show details"}>
              <ExpandButton
                expanded={showMeta}
                onClick={() => setShowMeta(!showMeta)}
              >
                <ExpandMoreIcon />
              </ExpandButton>
            </Tooltip>
          </Stack>
        </Stack>
      </ExpansionHeader>

      <Collapse in={showMeta}>
        <MetaInfo direction="row" spacing={2} alignItems="center">
          <Chip 
            label={expansion.model} 
            size="small" 
            color="primary" 
            variant="outlined"
          />
          <Chip 
            label={`${expansion.tokens_used} tokens`} 
            size="small" 
            variant="outlined"
          />
          <Typography variant="caption" color="text.secondary">
            Generated at {formatTime(expansion.created_at)}
          </Typography>
        </MetaInfo>
      </Collapse>

      <ExpansionContent>
        <div
          dangerouslySetInnerHTML={{
            __html: formatExpansionText(expansion.expansion_text),
          }}
        />
      </ExpansionContent>

      <Collapse in={isChatOpen}>
        <Box sx={{ borderTop: '1px solid rgba(226, 232, 240, 0.3)' }}>
          <ChatInterface
            messages={chatMessages}
            onSendMessage={onSendMessage}
            isLoading={isChatLoading}
            initialMessage={expansion.expansion_text}
          />
        </Box>
      </Collapse>

      {!isChatOpen && (
        <Box sx={{ p: 3, pt: 0 }}>
          <GradientButton
            onClick={onStartChat}
            startIcon={<ChatIcon />}
            fullWidth
          >
            Ask Follow-up Questions
          </GradientButton>
        </Box>
      )}
    </ExpansionCard>
  );
};

export default ExpansionPanel;