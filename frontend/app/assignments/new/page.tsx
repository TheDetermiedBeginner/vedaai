'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Upload, X, Calendar, Hash, Target, BookOpen,
  ChevronRight, Loader2, AlertCircle, FileText,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAssignmentStore } from '@/store/assignmentStore';
import type { QuestionType } from '../../../shared/types';

const QUESTION_TYPES: { value: QuestionType; label: string; desc: string }[] = [
  { value: 'mcq', label: 'MCQ', desc: 'Multiple Choice' },
  { value: 'short', label: 'Short Answer', desc: '2-3 sentences' },
  { value: 'long', label: 'Long Answer', desc: 'Essay format' },
  { value: 'true_false', label: 'True / False', desc: 'Binary choice' },
  { value: 'fill_blank', label: 'Fill in Blank', desc: 'Completion' },
];

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  subject: z.string().min(1, 'Subject is required'),
  gradeLevel: z.string().min(1, 'Grade level is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  questionTypes: z.array(z.string()).min(1, 'Select at least one question type'),
  numberOfQuestions: z.number().int().min(1, 'Min 1').max(50, 'Max 50'),
  totalMarks: z.number().int().min(1, 'Min 1').max(200, 'Max 200'),
  easyPct: z.number().min(0).max(100),
  mediumPct: z.number().min(0).max(100),
  hardPct: z.number().min(0).max(100),
  additionalInstructions: z.string().optional(),
}).refine((d) => d.easyPct + d.mediumPct + d.hardPct === 100, {
  message: 'Difficulty percentages must sum to 100',
  path: ['easyPct'],
});

type FormData = z.infer<typeof schema>;

export default function NewAssignmentPage() {
  const router = useRouter();
  const { submitAssignment, watchAssignment, isLoading, error, clearError } = useAssignmentStore();
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      easyPct: 40,
      mediumPct: 40,
      hardPct: 20,
      numberOfQuestions: 10,
      totalMarks: 50,
      questionTypes: ['mcq', 'short'],
    },
  });

  const selectedTypes = watch('questionTypes') as QuestionType[];
  const [easy, medium, hard] = [watch('easyPct'), watch('mediumPct'), watch('hardPct')];
  const diffSum = (easy || 0) + (medium || 0) + (hard || 0);

  const toggleType = (type: QuestionType) => {
    const current = selectedTypes || [];
    if (current.includes(type)) {
      if (current.length === 1) return;
      setValue('questionTypes', current.filter((t) => t !== type));
    } else {
      setValue('questionTypes', [...current, type]);
    }
  };

  const onSubmit = async (data: FormData) => {
    clearError();
    try {
      const assignmentId = await submitAssignment({
        title: data.title,
        subject: data.subject,
        gradeLevel: data.gradeLevel,
        dueDate: data.dueDate,
        questionTypes: data.questionTypes as QuestionType[],
        numberOfQuestions: data.numberOfQuestions,
        totalMarks: data.totalMarks,
        difficultyDistribution: { easy: data.easyPct, medium: data.mediumPct, hard: data.hardPct },
        additionalInstructions: data.additionalInstructions,
      }, uploadedFile || undefined);

      watchAssignment(assignmentId);
      router.push(`/assignments/${assignmentId}`);
    } catch {
      // error set in store
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Create Assignment</h1>
        <p className="text-sm text-gray-500 mt-1">Fill in the details and AI will generate your question paper</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-red-800">Error</p>
            <p className="text-sm text-red-600 mt-0.5">{error}</p>
          </div>
          <button onClick={clearError} className="ml-auto text-red-400 hover:text-red-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Assignment Details */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4 flex items-center gap-2">
            <BookOpen className="w-4 h-4" /> Assignment Details
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Title</label>
              <input {...register('title')} className="input" placeholder="e.g. Mid-Term Exam on Electricity" />
              {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title.message}</p>}
            </div>
            <div>
              <label className="label">Subject</label>
              <input {...register('subject')} className="input" placeholder="e.g. Physics" />
              {errors.subject && <p className="text-xs text-red-500 mt-1">{errors.subject.message}</p>}
            </div>
            <div>
              <label className="label">Grade Level</label>
              <input {...register('gradeLevel')} className="input" placeholder="e.g. Grade 10" />
              {errors.gradeLevel && <p className="text-xs text-red-500 mt-1">{errors.gradeLevel.message}</p>}
            </div>
            <div>
              <label className="label flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Due Date</label>
              <input type="date" {...register('dueDate')} className="input" />
              {errors.dueDate && <p className="text-xs text-red-500 mt-1">{errors.dueDate.message}</p>}
            </div>
          </div>
        </div>

        {/* File Upload */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4 flex items-center gap-2">
            <Upload className="w-4 h-4" /> Source Material <span className="text-gray-400 font-normal normal-case">(optional)</span>
          </h2>
          <div
            onClick={() => fileRef.current?.click()}
            className={clsx(
              'border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors',
              uploadedFile ? 'border-brand-300 bg-brand-50' : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
            )}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.txt,.md"
              className="hidden"
              onChange={(e) => setUploadedFile(e.target.files?.[0] || null)}
            />
            {uploadedFile ? (
              <div className="flex items-center justify-center gap-3">
                <FileText className="w-5 h-5 text-brand-500" />
                <span className="text-sm font-medium text-brand-700">{uploadedFile.name}</span>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setUploadedFile(null); }}
                  className="text-gray-400 hover:text-red-500 ml-2"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div>
                <Upload className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Drop a PDF or text file here, or click to browse</p>
                <p className="text-xs text-gray-400 mt-1">AI will use this as source material for questions</p>
              </div>
            )}
          </div>
        </div>

        {/* Question Types */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Question Types</h2>
          <div className="flex flex-wrap gap-2">
            {QUESTION_TYPES.map(({ value, label, desc }) => (
              <button
                key={value}
                type="button"
                onClick={() => toggleType(value)}
                className={clsx(
                  'px-3 py-2 rounded-lg border text-sm font-medium transition-all',
                  selectedTypes?.includes(value)
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                )}
              >
                <span>{label}</span>
                <span className={clsx('ml-1.5 text-xs', selectedTypes?.includes(value) ? 'text-brand-400' : 'text-gray-400')}>
                  {desc}
                </span>
              </button>
            ))}
          </div>
          {errors.questionTypes && <p className="text-xs text-red-500 mt-2">{errors.questionTypes.message}</p>}
        </div>

        {/* Number & Marks */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4 flex items-center gap-2">
            <Hash className="w-4 h-4" /> Questions & Marks
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Number of Questions</label>
              <input
                type="number"
                {...register('numberOfQuestions', { valueAsNumber: true })}
                className="input"
                min={1}
                max={50}
              />
              {errors.numberOfQuestions && <p className="text-xs text-red-500 mt-1">{errors.numberOfQuestions.message}</p>}
            </div>
            <div>
              <label className="label">Total Marks</label>
              <input
                type="number"
                {...register('totalMarks', { valueAsNumber: true })}
                className="input"
                min={1}
                max={200}
              />
              {errors.totalMarks && <p className="text-xs text-red-500 mt-1">{errors.totalMarks.message}</p>}
            </div>
          </div>
        </div>

        {/* Difficulty Distribution */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-1 flex items-center gap-2">
            <Target className="w-4 h-4" /> Difficulty Distribution
          </h2>
          <p className="text-xs text-gray-400 mb-4">Must sum to 100%</p>
          <div className="grid grid-cols-3 gap-4">
            {[
              { field: 'easyPct' as const, label: 'Easy', color: 'text-green-600' },
              { field: 'mediumPct' as const, label: 'Medium', color: 'text-yellow-600' },
              { field: 'hardPct' as const, label: 'Hard', color: 'text-red-600' },
            ].map(({ field, label, color }) => (
              <div key={field}>
                <label className={clsx('label', color)}>{label} %</label>
                <input
                  type="number"
                  {...register(field, { valueAsNumber: true })}
                  className="input"
                  min={0}
                  max={100}
                />
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden flex">
              <div className="bg-green-400 h-full transition-all" style={{ width: `${easy || 0}%` }} />
              <div className="bg-yellow-400 h-full transition-all" style={{ width: `${medium || 0}%` }} />
              <div className="bg-red-400 h-full transition-all" style={{ width: `${hard || 0}%` }} />
            </div>
            <span className={clsx('text-xs font-medium', diffSum === 100 ? 'text-green-600' : 'text-red-500')}>
              {diffSum}%
            </span>
          </div>
          {errors.easyPct && <p className="text-xs text-red-500 mt-2">{errors.easyPct.message}</p>}
        </div>

        {/* Additional Instructions */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">
            Additional Instructions <span className="text-gray-400 font-normal normal-case">(optional)</span>
          </h2>
          <textarea
            {...register('additionalInstructions')}
            className="input min-h-[100px] resize-y"
            placeholder="e.g. Focus on chapters 3-5. Avoid trigonometry questions."
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isLoading || diffSum !== 100}
            className="btn-primary flex items-center gap-2 px-6 py-3 text-base"
          >
            {isLoading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
            ) : (
              <>Generate Question Paper <ChevronRight className="w-4 h-4" /></>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
