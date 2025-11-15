import React, { useState, useEffect } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { createTheme } from '@mui/material/styles';
import Header from './components/Header/Header';
import FileUpload from './components/FileUpload/FileUpload';
import PDFViewer from './components/PDFViewer/PDFViewer';
import ExpansionPanel from './components/ExpansionPanel/ExpansionPanel';
import OnboardingModal from './components/OnboardingModal/OnboardingModal';
import Layout from './components/Layout/Layout';
import { mockRootProps } from './data/geminiClassroomMockData';
import { useLocalStorage } from './hooks';
import { formatDate, maskApiKey } from './utils';

// Import the theme
import baseTheme from './theme/theme';

// Create dark theme variant
const createAppTheme = (isDark: boolean) => {
  return createTheme({
    ...baseTheme,
    palette: {
      ...baseTheme.palette,
      mode: isDark ? 'dark' : 'light',
      ...(isDark && {
        background: {
          default: '#0f172a',
          paper: '#1e293b',
        },
        text: {
          primary: '#f8fafc',
          secondary: '#94a3b8',
        },
      }),
    },
  });
};

interface FileMetadata {
  file_id: string;
  filename: string;
  pages: number;
  uploaded_at: string;
}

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

const GeminiClassroomApp: React.FC = () => {
  // Theme state with localStorage persistence
  const [isDarkMode, setIsDarkMode] = useLocalStorage('gemini-classroom-dark-mode', false);
  const theme = createAppTheme(isDarkMode);

  // App state
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [selectedClass, setSelectedClass] = useState('Class 6');
  const [selectedSubject, setSelectedSubject] = useState('Science');
  const [userApiKey, setUserApiKey] = useState('');
  
  // File management
  const [uploadedFiles, setUploadedFiles] = useState<FileMetadata[]>([]);
  const [currentFile, setCurrentFile] = useState<FileMetadata | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageText, setPageText] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  
  // Upload state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  
  // Expansion state
  const [currentExpansion, setCurrentExpansion] = useState<ExpansionData | null>(null);
  const [isExpansionLoading, setIsExpansionLoading] = useState(false);
  const [expansionError, setExpansionError] = useState<string | null>(null);
  
  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Initialize session with backend (get session_id) and load files
  useEffect(() => {
    (async () => {
      try {
        const r = await fetch('/api/files');
        const data = await r.json();
        setSessionId(data.session_id || null);
        setUploadedFiles(data.files || []);
        if (data.files && data.files.length > 0) {
          setCurrentFile(data.files[0]);
          const pr = await fetch(`/api/file/${data.files[0].file_id}/page/1?session_id=${encodeURIComponent(data.session_id)}`);
          const pd = await pr.json();
          setPageText(pd.page_text || '');
        }
      } catch (e) {
        // fallback to mock
        setUploadedFiles(mockRootProps.sampleFiles);
        if (mockRootProps.sampleFiles.length > 0) {
          setCurrentFile(mockRootProps.sampleFiles[0]);
          setPageText('Ready. Select text to expand.');
        }
      }
    })();
  }, []);

  const handleOnboardingComplete = (data: {
    selectedClass: string;
    selectedSubject: string;
    apiKey: string;
  }) => {
    setSelectedClass(data.selectedClass);
    setSelectedSubject(data.selectedSubject);
    setUserApiKey(data.apiKey);
    setShowOnboarding(false);
  };

  const handleThemeToggle = () => {
    setIsDarkMode(!isDarkMode);
  };

  const handleApiKeySet = () => {
    // In a real app, this would validate and store the API key
    console.log('API key set:', userApiKey ? maskApiKey(userApiKey) : 'none');
  };

  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(0);
    setUploadError(null);

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      // Real API call to backend
      const formData = new FormData();
      formData.append('file', file);
      formData.append('class_level', selectedClass);
      formData.append('subject', selectedSubject);
      if (sessionId) formData.append('session_id', sessionId);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const data = await response.json();
      setSessionId(data.session_id || null);
      
      clearInterval(progressInterval);
      setUploadProgress(100);

      setUploadedFiles(prev => [...prev, data.file]);
      setCurrentFile(data.file);
      
      // Fetch first page text
      const pageResponse = await fetch(`/api/file/${data.file.file_id}/page/1?session_id=${encodeURIComponent(data.session_id)}`);
      const pageData = await pageResponse.json();
      setPageText(pageData.page_text || '');
      
    } catch (error) {
      setUploadError('Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  };

  const handleFileSelect = async (file: FileMetadata) => {
    setCurrentFile(file);
    setCurrentPage(1);
    setSelectedText('');
    setCurrentExpansion(null);
    setChatMessages([]);
    setIsChatOpen(false);
    
    try {
      const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : '';
      const response = await fetch(`/api/file/${file.file_id}/page/1${qs}`);
      const data = await response.json();
      setPageText(data.page_text || '');
    } catch (error) {
      console.error('Failed to fetch page text:', error);
      setPageText('');
    }
  };

  const handleFileDelete = (fileId: string) => {
    setUploadedFiles(prev => prev.filter(f => f.file_id !== fileId));
    if (currentFile?.file_id === fileId) {
      setCurrentFile(null);
      setPageText('');
      setSelectedText('');
      setCurrentExpansion(null);
      setChatMessages([]);
      setIsChatOpen(false);
    }
  };

  const handlePageChange = async (page: number) => {
    if (!currentFile) return;
    
    setCurrentPage(page);
    setSelectedText('');
    
    try {
      const qs = sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : '';
      const response = await fetch(`/api/file/${currentFile.file_id}/page/${page}${qs}`);
      const data = await response.json();
      setPageText(data.page_text || '');
    } catch (error) {
      console.error('Failed to fetch page text:', error);
      setPageText('');
    }
  };

  const handleTextSelection = (text: string) => {
    setSelectedText(text);
  };

  const handleExpandSelection = async () => {
    if (!selectedText || !currentFile) return;

    setIsExpansionLoading(true);
    setExpansionError(null);

    try {
      const response = await fetch('/api/expand', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          session_id: sessionId,
          file_id: currentFile.file_id,
          page_num: currentPage,
          selected_text: selectedText,
          user_api_key: userApiKey || null,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate expansion');
      }

      const data = await response.json();
      
      const expansion: ExpansionData = {
        expansion_id: data.expansion_id,
        expansion_text: data.expansion_text,
        model: data.model || 'gemini-1.5-flash',
        tokens_used: data.tokens_used || 0,
        created_at: new Date().toISOString(),
      };

      setCurrentExpansion(expansion);
      setChatMessages([]);
      setIsChatOpen(false);

    } catch (error) {
      setExpansionError('Failed to generate expansion. Please try again.');
    } finally {
      setIsExpansionLoading(false);
    }
  };

  const handleStartChat = () => {
    // Open/close chat UI; do not seed with mock messages.
    setIsChatOpen(!isChatOpen);
  };

  const handleSendMessage = async (message: string) => {
    if (!currentExpansion) return;

    const userMessage: ChatMessage = {
      message_id: `msg-${Date.now()}`,
      role: 'user',
      text: message,
      created_at: new Date().toISOString(),
    };

    setChatMessages(prev => [...prev, userMessage]);
    setIsChatLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          session_id: sessionId,
          expansion_id: currentExpansion.expansion_id,
          message: message,
          user_api_key: userApiKey || null,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const data = await response.json();
      
      const assistantMessage: ChatMessage = {
        message_id: data.message.message_id,
        role: 'assistant',
        text: data.message.text,
        created_at: data.message.created_at,
      };

      setChatMessages(prev => [...prev, assistantMessage]);

    } catch (error) {
      console.error('Chat message failed:', error);
      // Add error message to chat
      const errorMessage: ChatMessage = {
        message_id: `error-${Date.now()}`,
        role: 'assistant',
        text: 'Sorry, I encountered an error processing your message. Please try again.',
        created_at: new Date().toISOString(),
      };
      setChatMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleRegenerateExpansion = () => {
    handleExpandSelection();
  };

  const handleDownloadExpansion = () => {
    if (!currentExpansion) return;

    const blob = new Blob([currentExpansion.expansion_text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expansion-${currentExpansion.expansion_id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const headerComponent = (
    <Header
      selectedClass={selectedClass}
      selectedSubject={selectedSubject}
      apiKey={userApiKey}
      onClassChange={setSelectedClass}
      onSubjectChange={setSelectedSubject}
      onApiKeyChange={setUserApiKey}
      onSetApiKey={handleApiKeySet}
      onThemeToggle={handleThemeToggle}
      isDarkMode={isDarkMode}
      availableClasses={[...mockRootProps.availableClasses] as string[]}
      availableSubjects={[...mockRootProps.availableSubjects] as string[]}
    />
  );

  const leftContent = (
    <div>
      <FileUpload
        onFileUpload={handleFileUpload}
        uploadedFiles={uploadedFiles}
        onFileSelect={handleFileSelect}
        onFileDelete={handleFileDelete}
        isUploading={isUploading}
        uploadProgress={uploadProgress}
        error={uploadError}
      />
      
      <div style={{ marginTop: '24px' }}>
        <PDFViewer
          currentFile={currentFile}
          currentPage={currentPage}
          totalPages={currentFile?.pages || 0}
          pageText={pageText}
          selectedText={selectedText}
          sessionId={sessionId || undefined}
          onPageChange={handlePageChange}
          onTextSelection={handleTextSelection}
          onExpandSelection={handleExpandSelection}
          isLoading={false}
          error={null}
        />
      </div>
    </div>
  );

  const rightContent = (
    <ExpansionPanel
      expansion={currentExpansion}
      isLoading={isExpansionLoading}
      error={expansionError}
      onStartChat={handleStartChat}
      onRegenerateExpansion={handleRegenerateExpansion}
      onDownloadExpansion={handleDownloadExpansion}
      chatMessages={chatMessages}
      onSendMessage={handleSendMessage}
      isChatOpen={isChatOpen}
      isChatLoading={isChatLoading}
    />
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Layout
        header={headerComponent}
        leftContent={leftContent}
        rightContent={rightContent}
        showRightPanel={!!currentExpansion}
      />
      
      <OnboardingModal
        open={showOnboarding}
        onClose={handleOnboardingComplete}
        availableClasses={mockRootProps.availableClasses}
        availableSubjects={mockRootProps.availableSubjects}
        fallbackApiKey={mockRootProps.fallbackApiKey}
      />
    </ThemeProvider>
  );
};

export default GeminiClassroomApp;