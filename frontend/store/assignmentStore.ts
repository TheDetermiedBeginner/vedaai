import { create } from 'zustand';
import type { Assignment, AssignmentInput, QuestionPaper } from '../../shared/types';
import { createAssignment, getAssignments, getAssignment, regenerateAssignment } from '@/lib/api';
import { subscribeToAssignment, unsubscribeFromAssignment, getSocket } from '@/lib/socket';

interface GenerationProgress {
  progress: number;
  message: string;
}

interface AssignmentStore {
  assignments: Assignment[];
  currentAssignment: Assignment | null;
  generationProgress: GenerationProgress | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchAssignments: () => Promise<void>;
  fetchAssignment: (id: string) => Promise<void>;
  submitAssignment: (input: AssignmentInput, file?: File) => Promise<string>;
  regenerate: (id: string) => Promise<void>;
  watchAssignment: (id: string) => void;
  stopWatching: (id: string) => void;
  clearError: () => void;
  setCurrentAssignment: (a: Assignment | null) => void;
}

export const useAssignmentStore = create<AssignmentStore>((set, get) => ({
  assignments: [],
  currentAssignment: null,
  generationProgress: null,
  isLoading: false,
  error: null,

  fetchAssignments: async () => {
    set({ isLoading: true, error: null });
    try {
      const assignments = await getAssignments();
      set({ assignments, isLoading: false });
    } catch {
      set({ error: 'Failed to load assignments', isLoading: false });
    }
  },

  fetchAssignment: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const assignment = await getAssignment(id);
      set({ currentAssignment: assignment, isLoading: false });
    } catch {
      set({ error: 'Failed to load assignment', isLoading: false });
    }
  },

  submitAssignment: async (input: AssignmentInput, file?: File) => {
    set({ isLoading: true, error: null, generationProgress: null });
    try {
      const { assignmentId } = await createAssignment(input, file);
      set({ isLoading: false });
      return assignmentId;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create assignment';
      set({ error: msg, isLoading: false });
      throw err;
    }
  },

  regenerate: async (id: string) => {
    set({ generationProgress: null, error: null });
    try {
      await regenerateAssignment(id);
      set((state) => ({
        currentAssignment: state.currentAssignment
          ? { ...state.currentAssignment, status: 'pending' }
          : null,
      }));
    } catch {
      set({ error: 'Failed to regenerate assignment' });
    }
  },

  watchAssignment: (id: string) => {
    subscribeToAssignment(id);
    const socket = getSocket();

    socket.on('job:started', ({ assignmentId }: { assignmentId: string }) => {
      if (assignmentId !== id) return;
      set({ generationProgress: { progress: 10, message: 'Generating your question paper...' } });
    });

    socket.on('job:progress', ({ assignmentId, data }: { assignmentId: string; data: { progress: number; message: string } }) => {
      if (assignmentId !== id) return;
      set({ generationProgress: { progress: data.progress, message: data.message } });
    });

    socket.on('job:completed', ({ assignmentId, data }: { assignmentId: string; data: { result: QuestionPaper } }) => {
      if (assignmentId !== id) return;
      set((state) => ({
        generationProgress: null,
        currentAssignment: state.currentAssignment
          ? { ...state.currentAssignment, status: 'completed', result: data.result }
          : null,
      }));
      get().fetchAssignments();
    });

    socket.on('job:failed', ({ assignmentId, data }: { assignmentId: string; data: { error: string } }) => {
      if (assignmentId !== id) return;
      set({
        generationProgress: null,
        error: `Generation failed: ${data.error}`,
      });
    });
  },

  stopWatching: (id: string) => {
    unsubscribeFromAssignment(id);
    const socket = getSocket();
    socket.off('job:started');
    socket.off('job:progress');
    socket.off('job:completed');
    socket.off('job:failed');
  },

  clearError: () => set({ error: null }),
  setCurrentAssignment: (a) => set({ currentAssignment: a }),
}));
