export type Difficulty = 'easy' | 'medium' | 'hard';
export type QuestionType = 'mcq' | 'short' | 'long' | 'true_false' | 'fill_blank';
export type AssignmentStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface Question {
  id: number;
  text: string;
  difficulty: Difficulty;
  marks: number;
  type: QuestionType;
  options?: string[]; // for MCQ
}

export interface Section {
  id: string;
  title: string;
  instruction: string;
  questions: Question[];
  totalMarks: number;
}

export interface QuestionPaper {
  sections: Section[];
  totalMarks: number;
  totalQuestions: number;
  generatedAt: string;
}

export interface AssignmentInput {
  title: string;
  subject: string;
  gradeLevel: string;
  dueDate: string;
  questionTypes: QuestionType[];
  numberOfQuestions: number;
  totalMarks: number;
  difficultyDistribution: {
    easy: number;
    medium: number;
    hard: number;
  };
  additionalInstructions?: string;
  fileContent?: string;
}

export interface Assignment {
  _id: string;
  input: AssignmentInput;
  status: AssignmentStatus;
  result?: QuestionPaper;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WebSocketEvent {
  type: 'job:started' | 'job:progress' | 'job:completed' | 'job:failed';
  assignmentId: string;
  data?: {
    progress?: number;
    message?: string;
    result?: QuestionPaper;
    error?: string;
  };
}
