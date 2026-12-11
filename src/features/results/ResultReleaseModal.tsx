/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  CheckCircle2, XCircle, Send, Eye, EyeOff, Lock, Unlock, 
  Users, AlertCircle, X, Search, FileText, CheckSquare, 
  Square, ShieldAlert, Check, RefreshCw
} from 'lucide-react';

export interface ResultReleaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  exam: any;
  results: any[];
  students: any[];
  token: string | null;
  onSuccess?: (updatedExam: any) => void;
  addToast?: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void;
}

export default function ResultReleaseModal({
  isOpen,
  onClose,
  exam,
  results,
  students,
  token,
  onSuccess,
  addToast
}: ResultReleaseModalProps) {
  if (!isOpen || !exam) return null;

  // Filter only candidate records for this specific examination paper
  const examCandidateResults = useMemo(() => {
    return results.filter(r => {
      const matchExam = String(r.examId).trim().toLowerCase() === String(exam.id).trim().toLowerCase();
      const isTaken = r.status === 'submitted' || r.status === 'completed' || Boolean(r.submittedAt) || (r.score !== null && r.score !== undefined);
      return matchExam && isTaken;
    });
  }, [results, exam.id]);

  // Exam configuration states
  const [releaseResults, setReleaseResults] = useState<boolean>(() => {
    return Boolean(exam.resultsReleased);
  });

  const [allowReview, setAllowReview] = useState<boolean>(() => {
    return exam.allowReviewMissedAnswers !== false;
  });

  const [markCompleted, setMarkCompleted] = useState<boolean>(() => {
    return Boolean(exam.isCompleted);
  });

  // Candidate release mode: 'ALL' or 'CUSTOM'
  const [releaseMode, setReleaseMode] = useState<'ALL' | 'CUSTOM'>('ALL');
  
  // Set of selected result IDs for release
  const [selectedResultIds, setSelectedResultIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    examCandidateResults.forEach(r => {
      if (r.resultsReleased !== false) {
        initial.add(String(r.id));
      }
    });
    return initial;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PASS' | 'FAIL' | 'FLAGGED'>('ALL');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync state whenever exam prop changes or modal opens
  useEffect(() => {
    if (isOpen && exam) {
      setReleaseResults(exam.resultsReleased === undefined ? true : Boolean(exam.resultsReleased));
      setAllowReview(exam.allowReviewMissedAnswers !== false);
      setMarkCompleted(Boolean(exam.isCompleted));
      
      const setIds = new Set<string>();
      examCandidateResults.forEach(r => {
        // Default to true unless explicitly flagged false
        if (r.resultsReleased !== false) {
          setIds.add(String(r.id));
        } else if (exam.resultsReleased === false) {
          // If the exam was previously unreleased, default all submitted students to selected for release
          setIds.add(String(r.id));
        }
      });
      setSelectedResultIds(setIds);
      setReleaseMode('ALL');
      setSearchQuery('');
      setStatusFilter('ALL');
    }
  }, [isOpen, exam?.id, exam?.resultsReleased, exam?.allowReviewMissedAnswers, exam?.isCompleted, examCandidateResults.length]);

  // Statistics
  const stats = useMemo(() => {
    const total = examCandidateResults.length;
    const scores = examCandidateResults.map(r => (Number(r.score) / (Number(r.totalPossible) || 1)) * 100);
    const passMark = exam.passMark || 50;
    const passedCount = scores.filter(s => s >= passMark).length;
    const failedCount = total - passedCount;
    const average = total > 0 ? (scores.reduce((a, b) => a + b, 0) / total).toFixed(1) : '0';
    
    // Theory marking status
    const isTheoryApplicable = exam.examType === 'THEORY_ONLY' || exam.examType === 'HYBRID' || (exam.theoryConfig?.questions && exam.theoryConfig.questions.length > 0);
    const theoryMarkedCount = examCandidateResults.filter(r => Boolean(r.isTheoryMarked)).length;
    const theoryPendingCount = isTheoryApplicable ? total - theoryMarkedCount : 0;

    const violationsCount = examCandidateResults.filter(r => Number(r.violations || 0) > 0).length;

    return {
      total,
      passedCount,
      failedCount,
      average,
      passRate: total > 0 ? ((passedCount / total) * 100).toFixed(1) : '0',
      isTheoryApplicable,
      theoryMarkedCount,
      theoryPendingCount,
      violationsCount
    };
  }, [examCandidateResults, exam]);

  // Filtered candidate list for display in table
  const filteredCandidates = useMemo(() => {
    return examCandidateResults.filter(r => {
      const studentObj = students.find(s => 
        String(s.id).trim().toLowerCase() === String(r.studentId).trim().toLowerCase() ||
        String(s.username).trim().toLowerCase() === String(r.studentId).trim().toLowerCase() ||
        (s.admissionNo && String(s.admissionNo).trim().toLowerCase() === String(r.studentId).trim().toLowerCase())
      );

      const parts = studentObj ? [studentObj.lastName, studentObj.firstName, studentObj.otherName].filter(Boolean).map(x => String(x).trim()) : [];
      const fullName = parts.length > 0 
        ? parts.join(' ') 
        : (studentObj?.name || (r.studentName && !r.studentName.startsWith('user-') ? r.studentName : (r.studentAdmissionNo ? `Candidate (${r.studentAdmissionNo})` : r.studentName || r.studentId || '')));
      const admNo = String(studentObj?.admissionNo || r.studentAdmissionNo || r.admissionNo || '');
      
      const matchesSearch = !searchQuery.trim() || 
        fullName.toLowerCase().includes(searchQuery.toLowerCase()) || 
        admNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(r.studentName || '').toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      const percent = (Number(r.score) / (Number(r.totalPossible) || 1)) * 100;
      const isPassed = percent >= (exam.passMark || 50);
      const hasViolations = Number(r.violations || 0) > 0;

      if (statusFilter === 'PASS') return isPassed;
      if (statusFilter === 'FAIL') return !isPassed;
      if (statusFilter === 'FLAGGED') return hasViolations;

      return true;
    });
  }, [examCandidateResults, students, searchQuery, statusFilter, exam.passMark]);

  // Handlers for individual candidate selection
  const handleToggleCandidate = (resultId: string) => {
    setSelectedResultIds(prev => {
      const next = new Set(prev);
      if (next.has(resultId)) {
        next.delete(resultId);
      } else {
        next.add(resultId);
      }
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    setSelectedResultIds(prev => {
      const next = new Set(prev);
      filteredCandidates.forEach(r => next.add(String(r.id)));
      return next;
    });
  };

  const handleDeselectAllFiltered = () => {
    setSelectedResultIds(prev => {
      const next = new Set(prev);
      filteredCandidates.forEach(r => next.delete(String(r.id)));
      return next;
    });
  };

  // Submit release settings to backend
  const handleConfirmSubmit = async () => {
    if (!token) {
      addToast?.('Authentication required to update result release settings.', 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        resultsReleased: releaseResults,
        allowReview: allowReview,
        allowReviewMissedAnswers: allowReview,
        markCompleted: markCompleted,
        scope: releaseMode,
        selectedResultIds: releaseMode === 'CUSTOM' ? Array.from(selectedResultIds) : undefined
      };

      const res = await fetch(`/api/teacher/exams/${exam.id}/release`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (res.ok) {
        const actionLabel = releaseResults 
          ? (releaseMode === 'CUSTOM' ? `Released results to ${selectedResultIds.size} selected candidates` : 'Released results to all examination candidates')
          : 'Exam results placed on hold';
        
        addToast?.(`${actionLabel} successfully!`, 'success');
        onSuccess?.(data.exam || { ...exam, resultsReleased: releaseResults, allowReviewMissedAnswers: allowReview, isCompleted: markCompleted });
        onClose();
      } else {
        addToast?.(data.error || 'Failed to update result release settings', 'error');
      }
    } catch (err: any) {
      addToast?.(err.message || 'Network error updating results release', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-150 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-xs ${
              releaseResults ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
            }`}>
              {releaseResults ? <Send size={20} /> : <EyeOff size={20} />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {releaseResults ? 'Release Examination Results' : 'Hold Examination Results'}
                </h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                  exam.resultsReleased 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}>
                  Current: {exam.resultsReleased ? 'Published' : 'On-Hold'}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5 line-clamp-1">
                Paper: <b className="text-slate-800">{exam.title}</b> • Mode: <span className="font-semibold text-slate-700">{exam.examType || 'OBJECTIVE_ONLY'}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            title="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-800 flex-1">
          
          {/* Quick Stats Overview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Submitted Papers</span>
              <span className="text-lg font-black text-slate-900 mt-0.5 block">{stats.total} Candidates</span>
            </div>
            <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-2xl p-3">
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">Pass Rate</span>
              <span className="text-lg font-black text-emerald-700 mt-0.5 block">{stats.passRate}% ({stats.passedCount})</span>
            </div>
            <div className="bg-blue-50/60 border border-blue-200/80 rounded-2xl p-3">
              <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">Mean Score</span>
              <span className="text-lg font-black text-blue-700 mt-0.5 block">{stats.average}%</span>
            </div>
            <div className={`border rounded-2xl p-3 ${
              stats.violationsCount > 0 
                ? 'bg-rose-50/60 border-rose-200 text-rose-700' 
                : 'bg-slate-50 border-slate-200/80 text-slate-600'
            }`}>
              <span className="text-[10px] font-bold uppercase tracking-wider block">Proctor Flags</span>
              <span className="text-lg font-black mt-0.5 block">
                {stats.violationsCount > 0 ? `${stats.violationsCount} Flagged` : '0 Clean'}
              </span>
            </div>
          </div>

          {/* Theory Warning (if theory questions are pending marking) */}
          {stats.isTheoryApplicable && stats.theoryPendingCount > 0 && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-xs text-amber-900">
              <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold">Theory Marking Pending ({stats.theoryPendingCount} of {stats.total} candidates)</h4>
                <p className="mt-0.5 text-amber-800 leading-relaxed">
                  Some students have written theory essay questions that have not yet been awarded marks on the Theory Broadsheet. Releasing results now will show composite scores based only on objective questions plus any currently saved theory marks.
                </p>
              </div>
            </div>
          )}

          {/* Core Configuration Toggles */}
          <div className="space-y-4 bg-slate-50/75 border border-slate-200 rounded-2xl p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Release Controls & Permissions</h4>
            
            {/* 1. Main Release State */}
            <div className="flex items-center justify-between gap-4 p-3 bg-white border border-slate-200 rounded-xl">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">Official Result Scores & Slips</span>
                  <span className={`px-2 py-0.2 rounded text-[10px] font-extrabold uppercase ${
                    releaseResults ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {releaseResults ? 'Visible to Students' : 'Hidden from Students'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  When enabled, candidates are authorized to see their raw scores, percentages, and print official CBT Result Slips.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setReleaseResults(!releaseResults)}
                className={`w-12 h-6.5 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                  releaseResults ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                  releaseResults ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>

            {/* 2. Answer Review Permission */}
            <div className="flex items-center justify-between gap-4 p-3 bg-white border border-slate-200 rounded-xl">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">Candidate Answer & Solutions Review</span>
                  <span className={`px-2 py-0.2 rounded text-[10px] font-extrabold uppercase ${
                    allowReview ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {allowReview ? 'Review Permitted' : 'Review Restricted'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Allow candidates to open the question review modal to inspect correct answers, solutions, explanations, and teacher theory remarks.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setAllowReview(!allowReview)}
                className={`w-12 h-6.5 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                  allowReview ? 'bg-purple-600' : 'bg-slate-300'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                  allowReview ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>

            {/* 3. Mark Exam as Completed & Closed */}
            <div className="flex items-center justify-between gap-4 p-3 bg-white border border-slate-200 rounded-xl">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">Close Examination (Mark as Completed)</span>
                  <span className={`px-2 py-0.2 rounded text-[10px] font-extrabold uppercase ${
                    markCompleted ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {markCompleted ? 'Exam Closed' : 'Open for Sessions'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Finalizes the entire test period so no candidate may begin or resume tests. This unlocks immediate answer review for candidates.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setMarkCompleted(!markCompleted)}
                className={`w-12 h-6.5 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                  markCompleted ? 'bg-slate-900' : 'bg-slate-300'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform ${
                  markCompleted ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>
          </div>

          {/* Student Scope Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Target Candidates ({releaseMode === 'ALL' ? stats.total : selectedResultIds.size} of {stats.total} selected)
              </h4>

              {/* Toggle Mode Buttons */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setReleaseMode('ALL')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    releaseMode === 'ALL'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Candidates ({stats.total})
                </button>
                <button
                  type="button"
                  onClick={() => setReleaseMode('CUSTOM')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    releaseMode === 'CUSTOM'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Custom Selection ({selectedResultIds.size})
                </button>
              </div>
            </div>

            {/* If Custom Selection, show search filter and candidate table */}
            {releaseMode === 'CUSTOM' && (
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm space-y-2 p-3 bg-white">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
                    <input
                      type="text"
                      placeholder="Search candidate name or admission no..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={handleSelectAllFiltered}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg cursor-pointer"
                    >
                      Select Filtered
                    </button>
                    <button
                      type="button"
                      onClick={handleDeselectAllFiltered}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg cursor-pointer"
                    >
                      Deselect Filtered
                    </button>
                  </div>
                </div>

                {/* Candidate list table */}
                <div className="max-h-56 overflow-y-auto border border-slate-150 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      <tr>
                        <th className="p-2.5 w-8"></th>
                        <th className="p-2.5">Candidate Name</th>
                        <th className="p-2.5">Admission No</th>
                        <th className="p-2.5">Score</th>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCandidates.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-slate-400">
                            No candidates found matching criteria.
                          </td>
                        </tr>
                      ) : (
                        filteredCandidates.map(r => {
                          const isSelected = selectedResultIds.has(String(r.id));
                          const studentObj = students.find(s => 
                            String(s.id).trim().toLowerCase() === String(r.studentId).trim().toLowerCase() ||
                            String(s.username).trim().toLowerCase() === String(r.studentId).trim().toLowerCase() ||
                            (s.admissionNo && String(s.admissionNo).trim().toLowerCase() === String(r.studentId).trim().toLowerCase())
                          );
                          const parts = studentObj ? [studentObj.lastName, studentObj.firstName, studentObj.otherName].filter(Boolean).map(x => String(x).trim()) : [];
                          const fullName = parts.length > 0 
                            ? parts.join(' ') 
                            : (studentObj?.name || (r.studentName && !r.studentName.startsWith('user-') ? r.studentName : (r.studentAdmissionNo ? `Candidate (${r.studentAdmissionNo})` : r.studentName || r.studentId)));
                          const admissionNumber = studentObj?.admissionNo || r.studentAdmissionNo || r.admissionNo || 'N/A';
                          const percent = ((Number(r.score) / (Number(r.totalPossible) || 1)) * 100).toFixed(1);
                          const isPassed = Number(percent) >= (exam.passMark || 50);

                          return (
                            <tr 
                              key={r.id} 
                              onClick={() => handleToggleCandidate(String(r.id))}
                              className={`cursor-pointer transition-colors ${
                                isSelected ? 'bg-blue-50/40 hover:bg-blue-50/70' : 'hover:bg-slate-50'
                              }`}
                            >
                              <td className="p-2.5 text-center">
                                {isSelected ? (
                                  <CheckSquare size={15} className="text-blue-600" />
                                ) : (
                                  <Square size={15} className="text-slate-300" />
                                )}
                              </td>
                              <td className="p-2.5 font-bold text-slate-900">
                                {fullName}
                              </td>
                              <td className="p-2.5 font-mono text-slate-500 text-[11px]">
                                {admissionNumber}
                              </td>
                              <td className="p-2.5 font-bold">
                                {r.score} / {r.totalPossible} ({percent}%)
                              </td>
                              <td className="p-2.5">
                                <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                  isPassed ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                                }`}>
                                  {isPassed ? 'PASS' : 'FAIL'}
                                </span>
                                {Number(r.violations || 0) > 0 && (
                                  <span className="ml-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-100 text-rose-700">
                                    Flagged
                                  </span>
                                )}
                              </td>
                              <td className="p-2.5 text-right">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  isSelected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                                }`}>
                                  {isSelected ? 'Will Release' : 'Hold Back'}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/80 flex items-center justify-between flex-wrap gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-xl transition-all cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleConfirmSubmit}
              className={`flex items-center gap-2 px-5 py-2.5 text-xs font-extrabold rounded-xl shadow-md cursor-pointer transition-all ${
                releaseResults
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-amber-600 hover:bg-amber-700 text-white'
              }`}
            >
              {isSubmitting ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span>Saving to Database...</span>
                </>
              ) : releaseResults ? (
                <>
                  <Send size={14} />
                  <span>Publish & Release Results ({releaseMode === 'ALL' ? stats.total : selectedResultIds.size} Candidates)</span>
                </>
              ) : (
                <>
                  <EyeOff size={14} />
                  <span>Unpublish & Hold Back Results</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
