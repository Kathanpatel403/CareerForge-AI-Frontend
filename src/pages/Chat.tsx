import { useState, useRef, useEffect } from 'react';
import { Send, User as UserIcon, Bot, Sparkles, History as HistoryIcon, LogOut, Plus, Paperclip, FileText, Download, X, Briefcase } from 'lucide-react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { getSessionDetails } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import '../App.css';

interface Message {
  role: 'user' | 'ai';
  content: string;
  file_id?: string;
  file_name?: string;
  file_type?: string;
}

export default function Chat() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isLoadingMsg, setIsLoadingMsg] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user, logoutState } = useAuth();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoadingMsg]);

  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    if (sessionId) {
      loadSession(sessionId);
    } else {
      startNewChat();
    }
  }, [searchParams]);

  const loadSession = async (sessionId: string) => {
    if (isLoadingMsg) return;
    try {
      setCurrentSessionId(sessionId);
      const data = await getSessionDetails(sessionId);
      setMessages(data.messages);
    } catch (err) {
      console.error("Failed to load session", err);
    }
  };

  const startNewChat = () => {
    if (isLoadingMsg) return;
    setCurrentSessionId(null);
    setMessages([]);
    if (searchParams.get('session_id')) {
      navigate('/');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowedTypes.includes(file.type)) {
        alert("Please upload only PDF or Word documents.");
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        alert("Resume size must be under 2 MB.");
        return;
      }
      setSelectedFile(file);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDownload = async (fileId: string, fileName: string) => {
    try {
      const token = localStorage.getItem('token');
      const baseUrl = import.meta.env.VITE_API_URL || 'https://careerforge-ai-backend-dhly.onrender.com/api/v1';
      const response = await fetch(`${baseUrl}/copilot/chat/download/${fileId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error("Download Error:", err);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !selectedFile) || isLoadingMsg) return;

    const userMessage = input.trim();
    const currentFile = selectedFile;
    setInput('');
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    const userMsgObj: Message = { 
      role: 'user', 
      content: userMessage,
      file_name: currentFile?.name,
      file_type: currentFile?.type
    };
    
    setMessages(prev => [...prev, userMsgObj]);
    setIsLoadingMsg(true);
    setMessages(prev => [...prev, { role: 'ai', content: '' }]);

    try {
      const formData = new FormData();
      formData.append('message', userMessage);
      if (currentSessionId) formData.append('session_id', currentSessionId);
      if (currentFile) formData.append('file', currentFile);

      const token = localStorage.getItem('token');
      const baseUrl = import.meta.env.VITE_API_URL || 'https://careerforge-ai-backend-dhly.onrender.com/api/v1';
      
      const response = await fetch(`${baseUrl}/copilot/chat/stream`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (!response.ok) throw new Error('Failed to send message');

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader available');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim();
            if (!dataStr) continue;
            
            const data = JSON.parse(dataStr);
            
            if (data.session_id && !currentSessionId) {
              setCurrentSessionId(data.session_id);
              const newUrl = new URL(window.location.href);
              newUrl.searchParams.set('session_id', data.session_id);
              window.history.pushState({}, '', newUrl);
            }

            if (data.file_info && data.file_info.file_id) {
               setMessages(prev => {
                 const newMessages = [...prev];
                 for (let i = newMessages.length - 1; i >= 0; i--) {
                   if (newMessages[i].role === 'user') {
                     newMessages[i] = { ...newMessages[i], file_id: data.file_info.file_id };
                     break;
                   }
                 }
                 return newMessages;
               });
            }

            if (data.content) {
              setMessages(prev => {
                const lastMsgIdx = prev.length - 1;
                if (prev[lastMsgIdx] && prev[lastMsgIdx].role === 'ai') {
                  const newMessages = [...prev];
                  newMessages[lastMsgIdx] = {
                    ...newMessages[lastMsgIdx],
                    content: newMessages[lastMsgIdx].content + data.content
                  };
                  return newMessages;
                }
                return prev;
              });
            }

            if (data.status === 'completed') {
              setIsLoadingMsg(false);
              return;
            }
          }
        }
      }
      setIsLoadingMsg(false);
    } catch (err) {
      console.error("Chat Error:", err);
      setIsLoadingMsg(false);
      setMessages(prev => [
        ...prev.slice(0, -1),
        { role: 'ai', content: "Sorry, I encountered an error. Please try again." }
      ]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-header">
          <Sparkles className="icon" size={28} />
          <span>Career Forge AI</span>
        </div>

        <nav className="nav-menu">
          <button
            className={`nav-item ${!currentSessionId ? 'active' : ''}`}
            onClick={startNewChat}
          >
            <Plus size={20} />
            <span>New Chat</span>
          </button>

          <Link to="/history" className="nav-item">
            <HistoryIcon size={20} />
            <span>History</span>
          </Link>

          <Link to="/interview" className="nav-item">
            <Briefcase size={20} />
            <span>Interview Prep</span>
          </Link>
        </nav>

        <div className="sidebar-footer">
          <div className="user-profile-btn" onClick={() => navigate('/profile')}>
            <div className="user-info">
              <div className="avatar">
                {user?.profile_picture ? (
                  <img src={user.profile_picture} alt="Profile" />
                ) : (
                  <UserIcon size={24} color="var(--color-primary)" />
                )}
              </div>
              <div className="user-detail">
                <h4>{user?.full_name || 'My Account'}</h4>
                <p>{user?.email}</p>
              </div>
            </div>
          </div>

          <button className="nav-item" onClick={logoutState} style={{ width: '100%', color: '#ef4444', marginTop: '0.5rem', justifyContent: 'flex-start', padding: '0.75rem 1.25rem' }}>
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div className="chat-container">
          <header className="chat-header">
            <h1>Career Assistant</h1>
            <p>Your personal AI powered career guide</p>
          </header>

          <div className="chat-messages">
            {messages.length === 0 ? (
              <div className="empty-state">
                <Sparkles className="icon" />
                <h1>How can I help you, {user?.full_name?.split(' ')[0] || 'there'}?</h1>
                <p>Ask me about interview prep, resume reviews, or career paths.</p>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div key={idx} className={`message ${msg.role}`}>
                  <div className="avatar">
                    {msg.role === 'user' ? (
                      user?.profile_picture ? (
                        <img src={user.profile_picture} alt="Profile" />
                      ) : (
                        <UserIcon size={18} color="white" />
                      )
                    ) : (
                      <Bot size={18} />
                    )}
                  </div>
                  <div className="message-content">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.content}
                    </ReactMarkdown>
                    {msg.file_id && (
                      <div className="file-attachment" onClick={() => handleDownload(msg.file_id!, msg.file_name || 'attachment')}>
                        <FileText size={18} />
                        <div className="file-info">
                          <span className="file-name">{msg.file_name}</span>
                          <span className="file-size">{msg.file_type?.split('/')[1]?.toUpperCase()}</span>
                        </div>
                        <Download size={16} className="download-icon" />
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-input-area">
            {selectedFile && (
              <div className="file-upload-preview">
                <FileText size={16} color="var(--color-primary)" />
                <span style={{ flexGrow: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {selectedFile.name}
                </span>
                <button onClick={removeFile} style={{ color: 'var(--color-text-muted)' }}>
                  <X size={16} />
                </button>
              </div>
            )}
            <div className="input-container">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                style={{ display: 'none' }}
                accept=".pdf,.doc,.docx"
              />
              <button 
                className="attachment-button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoadingMsg}
              >
                <Paperclip size={20} />
              </button>
              <textarea
                className="message-input"
                placeholder="Type your message here..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                disabled={isLoadingMsg}
              />
              <button
                className="send-button"
                onClick={handleSend}
                disabled={(!input.trim() && !selectedFile) || isLoadingMsg}
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
