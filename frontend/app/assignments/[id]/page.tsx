'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Loader2, CheckCircle, XCircle, RefreshCw, ArrowRight } from 'lucide-react';
import { useAssignmentStore } from '@/store/assignmentStore';
import { clsx } from 'clsx';

export default function AssignmentStatusPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { currentAssignment, generationProgress, fetchAssignment, watchAssignment, stopWatching, error } =
    useAssignmentStore();

  useEffect(() => {
    fetchAssignment(id);
    watchAssignment(id);
    return () => stopWatching(id);
  }, [id, fetchAssignment, watchAssignment, stopWatching]);

  useEffect(() => {
    if (currentAssignment?.status === 'completed') {
      router.push(`/output/${id}`);
    }
  }, [currentAssignment?.status, id, router]);

  const status = currentAssignment?.status;
  const progress = generationProgress?.progress ?? (status === 'processing' ? 50 : status === 'pending' ? 0 : 100);
  const message = generationProgress?.message ?? (status === 'pending' ? 'Queued...' : status === 'processing' ? 'Generating...' : '');

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="card p-12 text-center max-w-md w-full mx-4">
        {status === 'failed' ? (
          <>
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Generation Failed</h2>
            <p className="text-sm text-gray-500 mb-6">{error || 'Something went wrong. Please try again.'}</p>
            <button
              onClick={() => router.push('/assignments/new')}
              className="btn-secondary inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Try Again
            </button>
          </>
        ) : (
          <>
            <div className="relative w-20 h-20 mx-auto mb-6">
              <div className="w-20 h-20 rounded-full border-4 border-brand-100 border-t-brand-600 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-bold text-brand-700">{progress}%</span>
              </div>
            </div>

            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {status === 'pending' ? 'Queued' : 'Generating Question Paper'}
            </h2>
            <p className="text-sm text-gray-500 mb-6">{message || 'AI is crafting your questions...'}</p>

            <div className="w-full bg-gray-100 rounded-full h-2 mb-4">
              <div
                className="bg-brand-600 h-2 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="space-y-2">
              {[
                { label: 'Assignment created', done: true },
                { label: 'Job queued', done: (progress ?? 0) >= 10 },
                { label: 'AI generating questions', done: (progress ?? 0) >= 80 },
                { label: 'Structuring paper', done: (progress ?? 0) >= 100 },
              ].map(({ label, done }) => (
                <div key={label} className="flex items-center gap-3 text-sm">
                  <div className={clsx(
                    'w-5 h-5 rounded-full flex items-center justify-center shrink-0',
                    done ? 'bg-brand-600' : 'bg-gray-200'
                  )}>
                    {done && <CheckCircle className="w-3 h-3 text-white" />}
                  </div>
                  <span className={done ? 'text-gray-700' : 'text-gray-400'}>{label}</span>
                </div>
              ))}
            </div>

            {currentAssignment?.status === 'completed' && (
              <button
                onClick={() => router.push(`/output/${id}`)}
                className="mt-6 btn-primary w-full flex items-center justify-center gap-2"
              >
                View Paper <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
