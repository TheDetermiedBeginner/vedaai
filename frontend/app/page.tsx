'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { PlusCircle, Clock, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { useAssignmentStore } from '@/store/assignmentStore';
import { format } from 'date-fns';
import type { AssignmentStatus } from '../../shared/types';
import { clsx } from 'clsx';

const statusConfig: Record<AssignmentStatus, { label: string; icon: typeof CheckCircle; color: string }> = {
  pending: { label: 'Queued', icon: Clock, color: 'text-yellow-600 bg-yellow-50' },
  processing: { label: 'Generating', icon: Loader2, color: 'text-blue-600 bg-blue-50' },
  completed: { label: 'Ready', icon: CheckCircle, color: 'text-green-600 bg-green-50' },
  failed: { label: 'Failed', icon: XCircle, color: 'text-red-600 bg-red-50' },
};

export default function DashboardPage() {
  const { assignments, isLoading, fetchAssignments } = useAssignmentStore();

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
          <p className="text-sm text-gray-500 mt-1">Manage and generate AI-powered question papers</p>
        </div>
        <Link href="/assignments/new" className="btn-primary flex items-center gap-2">
          <PlusCircle className="w-4 h-4" />
          Create Assignment
        </Link>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
        </div>
      ) : assignments.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="w-14 h-14 rounded-full bg-brand-50 flex items-center justify-center mx-auto mb-4">
            <PlusCircle className="w-7 h-7 text-brand-500" />
          </div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">No assignments yet</h3>
          <p className="text-sm text-gray-500 mb-6">Create your first AI-generated question paper</p>
          <Link href="/assignments/new" className="btn-primary inline-flex items-center gap-2">
            <PlusCircle className="w-4 h-4" /> Create Assignment
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {assignments.map((a) => {
            const s = statusConfig[a.status];
            const Icon = s.icon;
            return (
              <Link
                key={a._id}
                href={a.status === 'completed' ? `/output/${a._id}` : `/assignments/${a._id}`}
                className="card p-5 flex items-center justify-between hover:shadow-md transition-shadow group"
              >
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate group-hover:text-brand-600 transition-colors">
                    {a.input.title}
                  </h3>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-sm text-gray-500">{a.input.subject}</span>
                    <span className="text-gray-300">·</span>
                    <span className="text-sm text-gray-500">{a.input.gradeLevel}</span>
                    <span className="text-gray-300">·</span>
                    <span className="text-sm text-gray-500">{a.input.numberOfQuestions} questions</span>
                    <span className="text-gray-300">·</span>
                    <span className="text-sm text-gray-500">{a.input.totalMarks} marks</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 ml-4">
                  <span className="text-xs text-gray-400">
                    {format(new Date(a.createdAt), 'MMM d, yyyy')}
                  </span>
                  <span className={clsx('flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full', s.color)}>
                    <Icon className={clsx('w-3 h-3', a.status === 'processing' && 'animate-spin')} />
                    {s.label}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
