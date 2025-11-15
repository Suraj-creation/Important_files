// String formatting utilities for the Gemini CBSE Classroom application

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatTime = (dateString: string): string => {
  return new Date(dateString).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const maskApiKey = (key: string): string => {
  if (!key) return '';
  if (key.length <= 8) return key.slice(0, 2) + '***';
  return key.slice(0, 4) + '***' + key.slice(-4);
};

export const formatPageInfo = (current: number, total: number): string => {
  return `Page ${current} / ${total}`;
};

export const formatTokenUsage = (tokens: number): string => {
  return `${tokens.toLocaleString()} tokens`;
};

export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};