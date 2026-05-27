import axios from 'axios';
import type { Assignment, AssignmentInput } from '../../shared/types';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  timeout: 30000,
});

export async function createAssignment(
  input: AssignmentInput,
  file?: File
): Promise<{ assignmentId: string; status: string }> {
  const formData = new FormData();
  formData.append('data', JSON.stringify(input));
  if (file) formData.append('file', file);

  const res = await api.post('/api/assignments', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function getAssignments(): Promise<Assignment[]> {
  const res = await api.get('/api/assignments');
  return res.data;
}

export async function getAssignment(id: string): Promise<Assignment> {
  const res = await api.get(`/api/assignments/${id}`);
  return res.data;
}

export async function regenerateAssignment(id: string): Promise<void> {
  await api.post(`/api/assignments/${id}/regenerate`);
}
