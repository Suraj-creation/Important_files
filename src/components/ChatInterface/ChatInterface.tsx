import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  TextField,
  IconButton,
  Typography,
  Stack,
  Paper,
  Avatar,
  Fade,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PersonIcon from '@mui/icons-material/Person';

const ChatContainer = styled(Box)(({ theme }) => ({
  height: 400,
  display: 'flex',
  flexDirection: 'column',
  background: 'rgba(248, 250, 252, 0.5)',
  borderRadius: 12,
  border: '1px solid rgba(226, 232, 240, 0.3)',
  overflow: 'hidden',
}));

const MessagesContainer = styled(Box)(({ theme }) => ({
  flex: 1,
  overflowY: 'auto',
  padding: theme.spacing(1),
  '&::-webkit-scrollbar': {
    width: 6,
  },
  '&::-webkit-scrollbar-track': {
    background: 'transparent',
  },
  '&::-webkit-scrollbar-thumb': {
    background: theme.palette.grey[300],
    borderRadius: 3,
  },
  '&::-webkit-scrollbar-thumb:hover': {
    background: theme.palette.grey[400],
  },
}));

const MessageBubble = styled(Paper)<{ isUser: boolean }>(({ theme, isUser }) => ({
  padding: theme.spacing(1.5, 2),
  borderRadius: 16,
  maxWidth: '80%',
  wordWrap: 'break-word',
  background: isUser
    ? `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`
    : 'rgba(255, 255, 255, 0.9)',
  color: isUser ? 'white' : theme.palette.text.primary,
  border: isUser ? 'none' : '1px solid rgba(226, 232, 240, 0.3)',
  backdropFilter: 'blur(10px)',
  boxShadow: isUser
    ? '0 4px 12px rgba(6, 182, 212, 0.3)'
    : '0 2px 8px rgba(0, 0, 0, 0.05)',
  animation: 'slideIn 0.3s ease',
  '@keyframes slideIn': {
    from: {
      opacity: 0,
      transform: 'translateY(10px)',
    },
    to: {
      opacity: 1,
      transform: 'translateY(0)',
    },
  },
}));

const MessageRow = styled(Stack)<{ isUser: boolean }>(({ isUser }) => ({
  flexDirection: isUser ? 'row-reverse' : 'row',
  alignItems: 'flex-end',
  marginBottom: 16,
  gap: 8,
}));

const MessageAvatar = styled(Avatar)<{ isUser: boolean }>(({ theme, isUser }) => ({
  width: 32,
  height: 32,
  background: isUser
    ? `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`
    : theme.palette.grey[100],
  color: isUser ? 'white' : theme.palette.text.secondary,
}));

const ChatInput = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: 25,
    background: 'rgba(255, 255, 255, 0.8)',
    backdropFilter: 'blur(10px)',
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

const SendButton = styled(IconButton)(({ theme }) => ({
  background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  color: 'white',
  width: 48,
  height: 48,
  boxShadow: '0 4px 12px rgba(6, 182, 212, 0.3)',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 6px 20px rgba(6, 182, 212, 0.4)',
  },
  '&:disabled': {
    background: theme.palette.grey[300],
    color: theme.palette.grey[500],
    transform: 'none',
    boxShadow: 'none',
  },
}));

const TypingIndicator = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: theme.spacing(1, 2),
  color: theme.palette.text.secondary,
  fontSize: '0.875rem',
  '& .dots': {
    display: 'flex',
    gap: 4,
    '& span': {
      width: 6,
      height: 6,
      borderRadius: '50%',
      background: theme.palette.primary.main,
      animation: 'typing 1.4s infinite ease-in-out',
      '&:nth-of-type(1)': { animationDelay: '0s' },
      '&:nth-of-type(2)': { animationDelay: '0.2s' },
      '&:nth-of-type(3)': { animationDelay: '0.4s' },
    },
  },
  '@keyframes typing': {
    '0%, 80%, 100%': { opacity: 0.3, transform: 'scale(0.8)' },
    '40%': { opacity: 1, transform: 'scale(1)' },
  },
}));

interface ChatMessage {
  message_id: string;
  role: 'user' | 'assistant';
  text: string;
  created_at: string;
}

interface ChatInterfaceProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  initialMessage?: string;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  messages,
  onSendMessage,
  isLoading,
  initialMessage,
}) => {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = () => {
    const message = inputValue.trim();
    if (message && !isLoading) {
      onSendMessage(message);
      setInputValue('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatMessageText = (text: string) => {
    return text.split('\n').map((line, index) => (
      <React.Fragment key={index}>
        {line}
        {index < text.split('\n').length - 1 && <br />}
      </React.Fragment>
    ));
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <ChatContainer>
      <MessagesContainer>
        {initialMessage && messages.length === 0 && (
          <MessageRow isUser={false}>
            <MessageAvatar isUser={false}>
              <SmartToyIcon fontSize="small" />
            </MessageAvatar>
            <Box>
              <MessageBubble isUser={false} elevation={0}>
                <Typography variant="body2">
                  I've provided a detailed explanation above. Feel free to ask any follow-up questions!
                </Typography>
              </MessageBubble>
            </Box>
          </MessageRow>
        )}

        {messages.map((message) => (
          <Fade in key={message.message_id}>
            <MessageRow isUser={message.role === 'user'}>
              <MessageAvatar isUser={message.role === 'user'}>
                {message.role === 'user' ? (
                  <PersonIcon fontSize="small" />
                ) : (
                  <SmartToyIcon fontSize="small" />
                )}
              </MessageAvatar>
              <Box>
                <MessageBubble isUser={message.role === 'user'} elevation={0}>
                  <Typography variant="body2">
                    {formatMessageText(message.text)}
                  </Typography>
                </MessageBubble>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    display: 'block',
                    mt: 0.5,
                    textAlign: message.role === 'user' ? 'right' : 'left',
                  }}
                >
                  {formatTime(message.created_at)}
                </Typography>
              </Box>
            </MessageRow>
          </Fade>
        ))}

        {isLoading && (
          <MessageRow isUser={false}>
            <MessageAvatar isUser={false}>
              <SmartToyIcon fontSize="small" />
            </MessageAvatar>
            <TypingIndicator>
              <Typography variant="body2">AI is typing</Typography>
              <Box className="dots">
                <span />
                <span />
                <span />
              </Box>
            </TypingIndicator>
          </MessageRow>
        )}

        <div ref={messagesEndRef} />
      </MessagesContainer>

      <Box sx={{ p: 2, background: 'rgba(255, 255, 255, 0.5)', borderTop: '1px solid rgba(226, 232, 240, 0.3)' }}>
        <Stack direction="row" spacing={1} alignItems="flex-end">
          <ChatInput
            ref={inputRef}
            fullWidth
            multiline
            maxRows={3}
            placeholder="Ask a follow-up question..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isLoading}
            size="small"
          />
          <Tooltip title="Send message">
            <span style={{ display: 'inline-flex' }}>
              <SendButton
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isLoading}
              >
                {isLoading ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <SendIcon />
                )}
              </SendButton>
            </span>
          </Tooltip>
        </Stack>
      </Box>
    </ChatContainer>
  );
};

export default ChatInterface;