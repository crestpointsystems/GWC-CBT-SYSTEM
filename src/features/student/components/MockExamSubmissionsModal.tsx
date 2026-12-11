import React, { useState, useEffect } from 'react';
import { 
  X, BarChart2, Users, Award, Clock, Search, RefreshCw, 
  CheckCircle, XCircle, ChevronDown, ChevronUp, Edit3, 
  TrendingUp, Calendar, AlertCircle, Eye
} from 'lucide-react';
import { MockExam, MockExamResult } from '../../../types';

interface MockExamSubmissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  mockExamId: string;
  token: string | null;
  user: any;
  onOpenEdit?: (exam: MockExam) => void;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export const MockExamSubmissionsModal: React.FC<MockExamSubmissionsModalProps> = ({
  isOpen,
  onClose,
  mockExamId,
  token,
  user,
  onOpenEdit,
  addToast
}) => {
  if (!isOpen || !mockExamId) return null;

  const [isLoading, setIsLoading] = useState(true);
  const [exam, setExam] = useState<MockExam | null>(null);
  const [results, setResults] = useState<MockExamResult[]>([]);
  const [statistics, setStatistics] = useState<{
    totalAttempts: number;
    averageScore: number;
    averagePercentage: number;
    passRate: number;
  }>({
    totalAttempts: 0,
    averageScore: 0,
    averagePercentage: 0,
    passRate: 0
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'highest' | 'lowest' | 'newest'>('highest');
  const [expandedResultId, setExpandedResultId] = useState<string | null>(null);

  const fetchResults = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/mock-exams/${mockExamId}/results`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setResults(data);
          const totalAttempts = data.length;
          const avgScore = totalAttempts > 0 
            ? Number((data.reduce((acc, r) => acc + (Number(r.score) || 0), 0) / totalAttempts).toFixed(1)) 
            : 0;
          const avgPct = totalAttempts > 0 
            ? Math.round(data.reduce((acc, r) => acc + (Number(r.percentage) || 0), 0) / totalAttempts) 
            : 0;
          const passCount = data.filter(r => (Number(r.percentage) || 0) >= 50).length;
          const passRate = totalAttempts > 0 ? Math.round((passCount / totalAttempts) * 100) : 0;
          setStatistics({ totalAttempts, averageScore: avgScore, averagePercentage: avgPct, passRate });
        } else if (data && typeof data === 'object') {
          if (data.exam) setExam(data.exam);
          const resList = Array.isArray(data.results) ? data.results : [];
          setResults(resList);
          setStatistics(data.statistics || {
            totalAttempts: resList.length,
            averageScore: 0,
            averagePercentage: 0,
            passRate: 0
          });
        }
      } else {
        const err = await res.json().catch(() => ({}));
        addToast(err.error || 'Failed to load mock exam results.', 'error');
      }
    } catch {
      addToast('Network error while loading student submissions.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, [mockExamId, token]);

  // If exam was not in response, attempt to fetch exam info
  useEffect(() => {
    if (!exam && mockExamId) {
      fetch(`/api/mock-exams/${mockExamId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (data) setExam(data);
        })
        .catch(() => {});
    }
  }, [exam, mockExamId, token]);

  const filteredResults = results
    .filter(r => {
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      const name = (r.studentName || '').toLowerCase();
      const adm = (r.admissionNo || '').toLowerCase();
      return name.includes(term) || adm.includes(term);
    })
    .sort((a, b) => {
      if (sortBy === 'highest') return (b.score || 0) - (a.score || 0);
      if (sortBy === 'lowest') return (a.score || 0) - (b.score || 0);
      if (sortBy === 'newest') return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
      return 0;
    });

  const canEdit = Boolean(
    user?.role === 'ADMIN' || 
    user?.role === 'TEACHER' || 
    exam?.canEdit || 
    exam?.creatorId === user?.id
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <BarChart2 size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  {exam?.title || 'CBT Mock Practice Submissions'}
                </h2>
                {exam?.isClosed && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    Closed
                  </span>
                )}
                {exam?.allowRetakes && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Retakes Active
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium">
                {exam?.subjectName || 'Subject'} • {exam?.duration || 30} Mins • {exam?.questions?.length || 0} Questions
                {exam?.className ? ` • Class: ${exam.className}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canEdit && exam && onOpenEdit && (
              <button
                onClick={() => {
                  onClose();
                  onOpenEdit(exam);
                }}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 size={13} />
                <span>Edit Exam</span>
              </button>
            )}

            <button
              onClick={fetchResults}
              disabled={isLoading}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              title="Refresh Results"
            >
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            </button>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/70">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Attempts</span>
                <Users size={15} />
              </div>
              <div className="text-2xl font-black text-slate-900">{statistics.totalAttempts}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">Candidate submissions recorded</div>
            </div>

            <div className="p-4 bg-indigo-50/60 rounded-2xl border border-indigo-100">
              <div className="flex items-center justify-between text-indigo-400 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Average Score</span>
                <Award size={15} />
              </div>
              <div className="text-2xl font-black text-indigo-950">
                {statistics.averageScore}
                <span className="text-xs font-bold text-indigo-600/70 ml-1">
                  / {exam?.questions?.length || 'pts'}
                </span>
              </div>
              <div className="text-[10px] text-indigo-700/70 mt-0.5">Cohort performance score</div>
            </div>

            <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-100">
              <div className="flex items-center justify-between text-emerald-400 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Average Accuracy</span>
                <TrendingUp size={15} />
              </div>
              <div className="text-2xl font-black text-emerald-950">{statistics.averagePercentage}%</div>
              <div className="text-[10px] text-emerald-700/70 mt-0.5">Mean cohort percentage</div>
            </div>

            <div className="p-4 bg-purple-50/60 rounded-2xl border border-purple-100">
              <div className="flex items-center justify-between text-purple-400 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">Pass Rate</span>
                <CheckCircle size={15} />
              </div>
              <div className="text-2xl font-black text-purple-950">{statistics.passRate}%</div>
              <div className="text-[10px] text-purple-700/70 mt-0.5">Candidates scoring ≥ 50%</div>
            </div>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <input
                type="text"
                placeholder="Search by student name or admission number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-indigo-600 text-slate-900"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Sort By:</span>
              <select
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none"
              >
                <option value="highest">Highest Score</option>
                <option value="lowest">Lowest Score</option>
                <option value="newest">Most Recent</option>
              </select>
            </div>
          </div>

          {/* Submissions Table */}
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs">
            {isLoading ? (
              <div className="p-10 text-center text-slate-400 space-y-2">
                <RefreshCw size={24} className="animate-spin mx-auto text-indigo-600" />
                <p className="text-xs font-medium">Loading candidate submissions...</p>
              </div>
            ) : filteredResults.length === 0 ? (
              <div className="p-10 text-center text-slate-400 space-y-2">
                <AlertCircle size={28} className="mx-auto text-slate-300" />
                <p className="text-xs font-semibold text-slate-600">No mock exam submissions found.</p>
                <p className="text-[11px] text-slate-400">
                  {searchTerm ? 'Try adjusting your search query.' : 'Students will appear here once they complete this mock practice exam.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="p-3.5">Candidate</th>
                      <th className="p-3.5">Admission No</th>
                      <th className="p-3.5">Score</th>
                      <th className="p-3.5">Accuracy</th>
                      <th className="p-3.5">Time Spent</th>
                      <th className="p-3.5">Submitted On</th>
                      <th className="p-3.5 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredResults.map((result) => {
                      const isExpanded = expandedResultId === result.id;
                      const pct = Math.round(Number(result.percentage) || 0);
                      const timeMins = Math.floor((result.timeSpent || 0) / 60);
                      const timeSecs = (result.timeSpent || 0) % 60;

                      return (
                        <React.Fragment key={result.id}>
                          <tr className="hover:bg-slate-50/60 transition-colors">
                            <td className="p-3.5 font-bold text-slate-900 flex items-center gap-2">
                              <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-black">
                                {result.studentName ? result.studentName[0].toUpperCase() : 'S'}
                              </span>
                              <span>{result.studentName}</span>
                            </td>
                            <td className="p-3.5 text-slate-500 font-mono text-[11px]">
                              {result.admissionNo || '—'}
                            </td>
                            <td className="p-3.5 font-black text-slate-800">
                              {result.score} <span className="text-slate-400 font-normal text-[11px]">/ {result.totalPossible}</span>
                            </td>
                            <td className="p-3.5">
                              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                pct >= 70
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : pct >= 50
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}>
                                {pct}%
                              </span>
                            </td>
                            <td className="p-3.5 text-slate-600 font-medium text-[11px]">
                              {timeMins}m {timeSecs}s
                            </td>
                            <td className="p-3.5 text-slate-400 text-[11px]">
                              {new Date(result.submittedAt).toLocaleDateString()} {new Date(result.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="p-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => setExpandedResultId(isExpanded ? null : result.id)}
                                className="px-2.5 py-1 text-[11px] font-bold text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Eye size={12} />
                                <span>{isExpanded ? 'Hide' : 'Inspect'}</span>
                                {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                              </button>
                            </td>
                          </tr>

                          {/* Expandable Question-by-Question Breakdown */}
                          {isExpanded && (
                            <tr>
                              <td colSpan={7} className="p-4 bg-slate-50/70 border-b border-slate-200">
                                <div className="space-y-3">
                                  <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-bold text-slate-800">
                                      Candidate Response Audit — {result.studentName}
                                    </h4>
                                    <span className="text-[11px] text-slate-500 font-medium">
                                      {Object.keys(result.responses || {}).length} questions attempted
                                    </span>
                                  </div>

                                  {exam?.questions && exam.questions.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                      {exam.questions.map((q, qIdx) => {
                                        const selectedAnswer = result.responses?.[q.id];
                                        const isCorrect = selectedAnswer && String(selectedAnswer).toUpperCase() === String(q.correctAnswer).toUpperCase();

                                        return (
                                          <div
                                            key={q.id || qIdx}
                                            className={`p-3 rounded-xl border text-xs ${
                                              isCorrect
                                                ? 'bg-emerald-50/60 border-emerald-200'
                                                : selectedAnswer
                                                ? 'bg-rose-50/60 border-rose-200'
                                                : 'bg-slate-100/60 border-slate-200'
                                            }`}
                                          >
                                            <div className="flex items-start justify-between gap-2">
                                              <span className="font-bold text-slate-900">
                                                Q{qIdx + 1}: {q.content.length > 60 ? q.content.slice(0, 60) + '...' : q.content}
                                              </span>
                                              {isCorrect ? (
                                                <span className="text-emerald-600 font-bold flex items-center gap-0.5 text-[11px] shrink-0">
                                                  <CheckCircle size={12} /> Correct
                                                </span>
                                              ) : (
                                                <span className="text-rose-600 font-bold flex items-center gap-0.5 text-[11px] shrink-0">
                                                  <XCircle size={12} /> Incorrect
                                                </span>
                                              )}
                                            </div>

                                            <div className="mt-2 flex items-center gap-4 text-[11px]">
                                              <div>
                                                <span className="text-slate-400">Selected: </span>
                                                <span className="font-bold text-slate-800 font-mono">
                                                  {selectedAnswer || 'Not Answered'}
                                                </span>
                                              </div>
                                              <div>
                                                <span className="text-slate-400">Official Key: </span>
                                                <span className="font-bold text-emerald-700 font-mono">
                                                  {q.correctAnswer}
                                                </span>
                                              </div>
                                            </div>

                                            {q.explanation && (
                                              <p className="mt-1.5 text-[10px] text-slate-500 italic">
                                                Key rationale: {q.explanation}
                                              </p>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <p className="text-xs text-slate-400">Question data unavailable for breakdown.</p>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-400 font-medium">
            Showing {filteredResults.length} of {results.length} total candidate submissions
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
          >
            Close Submissions
          </button>
        </div>

      </div>
    </div>
  );
};
