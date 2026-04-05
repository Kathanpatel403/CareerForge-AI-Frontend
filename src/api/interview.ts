import client from './client';

export interface InterviewStartRequest {
  role: string;
  difficulty: string;
  mode: string;
  max_questions: number;
}

export interface InterviewResponse {
  current_question: any;
  evaluation:       any;
  score:            number | null;
  question_count:   number;
  max_questions:    number;
  is_completed:     boolean;
  performance_summary: any;
  question_history:    any[];
}

export const startInterview = async (data: InterviewStartRequest): Promise<InterviewResponse> => {
  const response = await client.post('/interview/start', data);
  return response.data;
};

export const submitAnswer = async (answer: string): Promise<InterviewResponse> => {
  const response = await client.post('/interview/answer', { answer });
  return response.data;
};

export const getCurrentInterview = async (): Promise<InterviewResponse> => {
  const response = await client.get('/interview/current');
  return response.data;
};

export const abandonInterview = async (): Promise<void> => {
  await client.delete('/interview/current');
};

export const pauseInterview = async (): Promise<void> => {
  await client.patch('/interview/pause');
};

export const resumeInterview = async (): Promise<InterviewResponse> => {
  const response = await client.patch('/interview/resume');
  return response.data;
};

export const getInProgressSessions = async (): Promise<any[]> => {
  const response = await client.get('/interview/in-progress');
  return response.data;
};

export const getInterviewHistory = async (): Promise<any[]> => {
  const response = await client.get('/interview/history');
  return response.data;
};

export const getInterviewDetails = async (id: string): Promise<any> => {
  const response = await client.get(`/interview/history/${id}`);
  return response.data;
};
