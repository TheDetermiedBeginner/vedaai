import mongoose, { Schema, Document } from 'mongoose';
import type { Assignment, AssignmentInput, QuestionPaper, AssignmentStatus } from '../../../shared/types';

export interface AssignmentDocument extends Omit<Assignment, '_id'>, Document {}

const QuestionSchema = new Schema({
  id: Number,
  text: String,
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
  marks: Number,
  type: { type: String, enum: ['mcq', 'short', 'long', 'true_false', 'fill_blank'] },
  options: [String],
});

const SectionSchema = new Schema({
  id: String,
  title: String,
  instruction: String,
  questions: [QuestionSchema],
  totalMarks: Number,
});

const QuestionPaperSchema = new Schema({
  sections: [SectionSchema],
  totalMarks: Number,
  totalQuestions: Number,
  generatedAt: String,
});

const AssignmentInputSchema = new Schema({
  title: String,
  subject: String,
  gradeLevel: String,
  dueDate: String,
  questionTypes: [String],
  numberOfQuestions: Number,
  totalMarks: Number,
  difficultyDistribution: {
    easy: Number,
    medium: Number,
    hard: Number,
  },
  additionalInstructions: String,
  fileContent: String,
});

const AssignmentSchema = new Schema(
  {
    input: AssignmentInputSchema,
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    result: QuestionPaperSchema,
    error: String,
  },
  { timestamps: true }
);

export const AssignmentModel = mongoose.model<AssignmentDocument>('Assignment', AssignmentSchema);
