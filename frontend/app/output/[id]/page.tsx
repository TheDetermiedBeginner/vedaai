'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Download, RefreshCw, ArrowLeft, Printer } from 'lucide-react';
import { useAssignmentStore } from '@/store/assignmentStore';
import { clsx } from 'clsx';
import type { Question, Difficulty } from '../../../shared/types';

const difficultyBadge: Record<Difficulty, string> = {
  easy: 'badge-easy',
  medium: 'badge-medium',
  hard: 'badge-hard',
};

const difficultyLabel: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Moderate',
  hard: 'Hard',
};

function QuestionItem({ q, index }: { q: Question; index: number }) {
  return (
    <div className="flex gap-4 py-4 border-b border-gray-100 last:border-0">
      <span className="text-sm font-semibold text-gray-500 w-7 shrink-0 pt-0.5">{index}.</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-800 leading-relaxed">{q.text}</p>
        {q.options && (
          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1">
            {q.options.map((opt, i) => (
              <span key={i} className="text-sm text-gray-600">
                ({String.fromCharCode(65 + i)}) {opt}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="shrink-0 flex flex-col items-end gap-1.5">
        <span className={difficultyBadge[q.difficulty]}>{difficultyLabel[q.difficulty]}</span>
        <span className="text-xs text-gray-500 font-medium">[{q.marks} {q.marks === 1 ? 'mark' : 'marks'}]</span>
      </div>
    </div>
  );
}

export default function OutputPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { currentAssignment, fetchAssignment, watchAssignment, stopWatching, regenerate } = useAssignmentStore();
  const printRef = useRef<HTMLDivElement>(null);
  const [studentName, setStudentName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [section, setSection] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    fetchAssignment(id);
    watchAssignment(id);
    return () => stopWatching(id);
  }, [id, fetchAssignment, watchAssignment, stopWatching]);

  const paper = currentAssignment?.result;
  const input = currentAssignment?.input;

  const handleExportPDF = async () => {
    if (!printRef.current) return;
    setIsExporting(true);
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(printRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      let yPos = 0;
      const pageHeight = pdf.internal.pageSize.getHeight();

      while (yPos < pdfHeight) {
        if (yPos > 0) pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, -yPos, pdfWidth, pdfHeight);
        yPos += pageHeight;
      }
      pdf.save(`${input?.title || 'question-paper'}.pdf`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleRegenerate = async () => {
    await regenerate(id);
    router.push(`/assignments/${id}`);
  };

  if (!paper) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Action Bar */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between print:hidden">
        <button onClick={() => router.push('/')} className="btn-secondary flex items-center gap-2 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRegenerate}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <RefreshCw className="w-4 h-4" /> Regenerate
          </button>
          <button
            onClick={() => window.print()}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <Printer className="w-4 h-4" /> Print
          </button>
          <button
            onClick={handleExportPDF}
            disabled={isExporting}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Download className="w-4 h-4" />
            {isExporting ? 'Exporting...' : 'Export PDF'}
          </button>
        </div>
      </div>

      {/* Paper */}
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div ref={printRef} className="bg-white shadow-sm rounded-xl border border-gray-200 p-10">
          {/* Header */}
          <div className="text-center border-b-2 border-gray-900 pb-5 mb-6">
            <h1 className="text-2xl font-bold text-gray-900 uppercase tracking-wide">{input?.title}</h1>
            <div className="flex justify-center gap-8 mt-2 text-sm text-gray-600">
              <span>Subject: <strong>{input?.subject}</strong></span>
              <span>Class: <strong>{input?.gradeLevel}</strong></span>
              <span>Total Marks: <strong>{paper.totalMarks}</strong></span>
              <span>Time: <strong>{Math.ceil(paper.totalMarks * 1.2)} mins</strong></span>
            </div>
          </div>

          {/* Student Info */}
          <div className="grid grid-cols-3 gap-6 mb-8 pb-6 border-b border-gray-200">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Name</label>
              <div className="mt-1 border-b border-gray-300 h-7 relative">
                <input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="absolute inset-0 bg-transparent text-sm outline-none border-none w-full print:hidden"
                  placeholder="Student name"
                />
                <span className="hidden print:block text-sm">{studentName}</span>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Roll Number</label>
              <div className="mt-1 border-b border-gray-300 h-7 relative">
                <input
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value)}
                  className="absolute inset-0 bg-transparent text-sm outline-none border-none w-full print:hidden"
                  placeholder="Roll no."
                />
                <span className="hidden print:block text-sm">{rollNo}</span>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Section</label>
              <div className="mt-1 border-b border-gray-300 h-7 relative">
                <input
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="absolute inset-0 bg-transparent text-sm outline-none border-none w-full print:hidden"
                  placeholder="Section"
                />
                <span className="hidden print:block text-sm">{section}</span>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="mb-6 p-3 bg-gray-50 rounded-lg border border-gray-200 text-sm text-gray-600">
            <strong>General Instructions:</strong> Read all questions carefully. Each question carries marks as indicated.
            {input?.additionalInstructions && ` ${input.additionalInstructions}`}
          </div>

          {/* Sections */}
          {paper.sections.map((s, si) => (
            <div key={s.id} className={clsx('mb-8', si > 0 && 'pt-6 border-t border-gray-200')}>
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-base font-bold text-gray-900">{s.title}</h2>
                <span className="text-sm font-semibold text-gray-600">[{s.totalMarks} Marks]</span>
              </div>
              <p className="text-xs text-gray-500 italic mb-4">{s.instruction}</p>
              <div>
                {s.questions.map((q, qi) => (
                  <QuestionItem key={q.id} q={q} index={qi + 1} />
                ))}
              </div>
            </div>
          ))}

          {/* Footer */}
          <div className="mt-8 pt-4 border-t border-gray-200 text-center">
            <p className="text-xs text-gray-400">*** End of Question Paper ***</p>
            <p className="text-xs text-gray-300 mt-1">Generated by VedaAI</p>
          </div>
        </div>

        {/* Stats bar */}
        <div className="mt-4 card p-4 flex gap-6 print:hidden">
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">{paper.totalQuestions}</p>
            <p className="text-xs text-gray-500">Questions</p>
          </div>
          <div className="w-px bg-gray-200" />
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">{paper.totalMarks}</p>
            <p className="text-xs text-gray-500">Total Marks</p>
          </div>
          <div className="w-px bg-gray-200" />
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">{paper.sections.length}</p>
            <p className="text-xs text-gray-500">Sections</p>
          </div>
          <div className="w-px bg-gray-200" />
          <div className="flex gap-4">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => {
              const count = paper.sections.flatMap((s) => s.questions).filter((q) => q.difficulty === d).length;
              return (
                <div key={d} className="text-center">
                  <p className="text-2xl font-bold text-gray-900">{count}</p>
                  <p className={clsx('text-xs', d === 'easy' ? 'text-green-600' : d === 'medium' ? 'text-yellow-600' : 'text-red-600')}>
                    {difficultyLabel[d]}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
