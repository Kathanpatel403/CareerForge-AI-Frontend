import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://careerforge-ai-backend-dhly.onrender.com/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getChatSessions = async () => {
    const response = await api.get('/copilot/sessions');
    return response.data;
  };
  
  export const getSessionDetails = async (sessionId: string) => {
    const response = await api.get(`/copilot/sessions/${sessionId}`);
    return response.data;
  };

  export const updateChatSession = async (sessionId: string, title: string) => {
    const response = await api.put(`/copilot/sessions/${sessionId}`, { title });
    return response.data;
  };
  
  export const deleteChatSession = async (sessionId: string) => {
    const response = await api.delete(`/copilot/sessions/${sessionId}`);
    return response.data;
  };
  
  export const getChatStreamUrl = (message: string, sessionId?: string) => {
    const token = localStorage.getItem('token');
    const baseUrl = import.meta.env.VITE_API_URL || 'https://careerforge-ai-backend-dhly.onrender.com/api/v1';
    let url = `${baseUrl}/copilot/chat/stream?message=${encodeURIComponent(message)}&token=${token}`;
    if (sessionId) {
      url += `&session_id=${sessionId}`;
    }
    return url;
  };
  
  // Keep this for backward compatibility if needed, but we'll use streaming
  export const chatWithCopilot = async (message: string, chatHistory: any[] = []) => {
    const response = await api.post('/copilot/chat', {
      message,
      chat_history: chatHistory,
    });
    return response.data;
  };

export default api;
