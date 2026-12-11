/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  CheckCircle, Clock, Search, ChevronLeft, ChevronRight, Save, 
  ArrowRight, FileText, UserCheck, AlertCircle, Award, CheckCircle2,
  Filter, HelpCircle, Layers, X
} from 'lucide-react';
import { Exam, Result, StudentTheoryResponse, TheoryQuestion } from '../../types';
import RichTextDisplay from '../../components/common/RichTextDisplay';

interface TheoryMarkingBroadsheetProps {
  exams: Exam[];
  results: Result[];
  students?: any[];
  questions?: any[];
  onRefreshResults: () => Promise<void>;
  token: string | null;
  addToast: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
  onClose?: () => void;
  initialExamId?: string;
}

export default function TheoryMarkingBroadsheet({
  exams,
  results,
  students = [],
  questions = [],
  onRefreshResults,
  token,
  addToast,
  onClose,
  initialExamId
}: TheoryMarkingBroadsheetProps) {
  // Only exams that have a theory component (HYBRID or THEORY_ONLY)
  const theoryExams = useMemo(() => {
    return exams.filter(e => e.examType === 'HYBRID' || e.examType === 'THEORY_ONLY' || (e.theoryConfig?.questions && e.theoryConfig.questions.length > 0));
  }, [exams]);

  const [selectedExamId, setSelectedExamId] = useState<string>(() => {
    if (initialExamId && theoryExams.some(e => String(e.id) === String(initialExamId))) {
      return String(initialExamId);
    }
    return theoryExams.length > 0 ? String(theoryExams[0].id) : '';
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'MARKED'>('ALL');

  // Active student being marked
  const [activeMarkingResultId, setActiveMarkingResultId] = useState<string | null>(null);
  const [currentMarksState, setCurrentMarksState] = useState<Record<string, { score: number; awardedMarks?: number; subPartScores?: Record<string, number>; feedback?: string }>>({});
  const [overallFeedback, setOverallFeedback] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);

  // Selected Exam Object
  const currentExam = useMemo(() => {
    return exams.find(e => String(e.id) === String(selectedExamId));
  }, [exams, selectedExamId]);

  // Exam theory questions
  const theoryQuestions: TheoryQuestion[] = currentExam?.theoryConfig?.questions || [];

  // Calculate accurate objective total marks from question points (e.g. 50 questions * 2 pts = 100 pts)
  const examTotalObjectiveMarks = useMemo(() => {
    if (!currentExam || currentExam.examType === 'THEORY_ONLY') return 0;

    // 1. Calculate from linked bank questions if available
    if (questions && questions.length > 0 && currentExam.questionIds && currentExam.questionIds.length > 0) {
      const linkedQuestions = questions.filter(q => 
        currentExam.questionIds.some((qid: any) => String(qid).trim().toLowerCase() === String(q.id).trim().toLowerCase())
      );
      if (linkedQuestions.length > 0) {
        const sumPoints = linkedQuestions.reduce((acc, q) => acc + (Number(q.marks) || 1), 0);
        if (sumPoints > 0) return sumPoints;
      }
    }

    // 2. From stored totalObjectiveMarks on exam
    if (Number(currentExam.totalObjectiveMarks) > 0) {
      return Number(currentExam.totalObjectiveMarks);
    }

    // 3. Fallback to questions count
    return currentExam.questionIds ? currentExam.questionIds.length : 0;
  }, [currentExam, questions]);

  const examTotalTheoryMarks = Number(currentExam?.totalTheoryMarks || currentExam?.theoryConfig?.totalTheoryMarks || 0);
  const examCombinedTotalMarks = (currentExam?.examType === 'THEORY_ONLY')
    ? examTotalTheoryMarks
    : (currentExam?.examType === 'OBJECTIVE_ONLY')
      ? examTotalObjectiveMarks
      : (examTotalObjectiveMarks + examTotalTheoryMarks);

  // Helper to resolve student real name
  const getCandidateDisplayName = (r: Result) => {
    // 1. Look up student in registered students list
    if (students && students.length > 0) {
      const s = students.find(item => 
        String(item.id).trim().toLowerCase() === String(r.studentId).trim().toLowerCase() ||
        String(item.username).trim().toLowerCase() === String(r.studentId).trim().toLowerCase() ||
        (item.admissionNo && String(item.admissionNo).trim().toLowerCase() === String(r.studentId).trim().toLowerCase())
      );
      if (s) {
        const parts = [s.lastName, s.firstName, s.otherName].filter(Boolean).map(x => String(x).trim());
        const fullName = parts.join(' ').trim() || `${s.firstName || ''} ${s.lastName || ''}`.trim() || s.name;
        if (fullName) return fullName;
      }
    }

    // 2. Check studentName stored directly in result
    if (r.studentName && !r.studentName.startsWith('user-') && !r.studentName.toLowerCase().includes('uuid') && r.studentName.length < 40) {
      return r.studentName;
    }

    // 3. Fallback to admission number if available
    if (r.studentAdmissionNo) {
      return `Candidate (${r.studentAdmissionNo})`;
    }

    return r.studentName || `Candidate (${r.studentId?.slice(0, 8) || 'Unknown'})`;
  };

  // Helper to resolve admission number
  const getCandidateAdmissionNumber = (r: Result) => {
    if (students && students.length > 0) {
      const s = students.find(item => 
        String(item.id).trim().toLowerCase() === String(r.studentId).trim().toLowerCase() ||
        String(item.username).trim().toLowerCase() === String(r.studentId).trim().toLowerCase() ||
        (item.admissionNo && String(item.admissionNo).trim().toLowerCase() === String(r.studentId).trim().toLowerCase())
      );
      if (s?.admissionNo) return s.admissionNo;
    }
    return r.studentAdmissionNo || (r.studentId?.startsWith('user-') ? 'N/A' : r.studentId);
  };

  // Filtered results for this exam
  const examResults = useMemo(() => {
    if (!selectedExamId) return [];
    return results.filter(r => String(r.examId) === String(selectedExamId));
  }, [results, selectedExamId]);

  // Search & Status filtered list
  const filteredResults = useMemo(() => {
    return examResults.filter(r => {
      const realName = getCandidateDisplayName(r);
      const admNo = getCandidateAdmissionNumber(r);
      const matchesSearch = !searchQuery || 
        realName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        admNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.studentName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.studentId?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const isMarked = r.isTheoryMarked === true;
      const matchesStatus = statusFilter === 'ALL' 
        ? true 
        : statusFilter === 'MARKED' 
          ? isMarked 
          : !isMarked;

      return matchesSearch && matchesStatus;
    });
  }, [examResults, searchQuery, statusFilter, students]);

  // Current active result index and object for next/previous navigation
  const currentResultIdx = useMemo(() => {
    if (!activeMarkingResultId) return -1;
    return filteredResults.findIndex(r => String(r.id) === String(activeMarkingResultId));
  }, [filteredResults, activeMarkingResultId]);

  const activeResult = currentResultIdx >= 0 ? filteredResults[currentResultIdx] : null;

  // Open candidate grading view
  const handleOpenMarking = (res: Result) => {
    setActiveMarkingResultId(String(res.id));
    setOverallFeedback(res.theoryFeedback || (res as any).feedback || (res.theoryMarks as any)?.__overallFeedback?.feedback || '');
    // Pre-populate with existing marks if present
    const existing = res.theoryMarks || {};
    const initMarks: Record<string, { score: number; awardedMarks?: number; subPartScores?: Record<string, number>; feedback?: string }> = {};

    theoryQuestions.forEach(q => {
      if (existing[q.id]) {
        const qScore = existing[q.id].score ?? existing[q.id].awardedMarks ?? 0;
        initMarks[q.id] = {
          score: qScore,
          awardedMarks: qScore,
          subPartScores: existing[q.id].subPartScores || {},
          feedback: existing[q.id].feedback || ''
        };
      } else {
        initMarks[q.id] = {
          score: 0,
          awardedMarks: 0,
          subPartScores: {},
          feedback: ''
        };
      }
    });

    setCurrentMarksState(initMarks);
  };

  // Update question feedback
  const handleUpdateQuestionFeedback = (qId: string, feedback: string) => {
    setCurrentMarksState(prev => ({
      ...prev,
      [qId]: {
        ...prev[qId],
        feedback
      }
    }));
  };

  // Update question score with decimal support and 2-decimal precision
  const handleUpdateQuestionScore = (qId: string, score: number, maxScore: number) => {
    const rounded = isNaN(score) ? 0 : Math.round(score * 100) / 100;
    const safeScore = Math.min(Math.max(0, rounded), maxScore);
    setCurrentMarksState(prev => ({
      ...prev,
      [qId]: {
        ...prev[qId],
        score: safeScore,
        awardedMarks: safeScore
      }
    }));
  };

  // Autofill full score for question
  const handleAutoFillQuestionFull = (q: TheoryQuestion) => {
    const maxScore = Number(q.marks) || 0;
    if (q.hasSubParts && q.subParts && q.subParts.length > 0) {
      const subPartScores: Record<string, number> = {};
      q.subParts.forEach(sp => {
        subPartScores[sp.id] = Number(sp.marks) || 0;
      });
      setCurrentMarksState(prev => ({
        ...prev,
        [q.id]: {
          ...prev[q.id],
          score: maxScore,
          awardedMarks: maxScore,
          subPartScores
        }
      }));
    } else {
      handleUpdateQuestionScore(q.id, maxScore, maxScore);
    }
  };

  // Autofill half score for question
  const handleAutoFillQuestionHalf = (q: TheoryQuestion) => {
    const maxScore = Number(q.marks) || 0;
    const halfScore = Math.round((maxScore / 2) * 100) / 100;
    if (q.hasSubParts && q.subParts && q.subParts.length > 0) {
      const subPartScores: Record<string, number> = {};
      let subTotal = 0;
      q.subParts.forEach(sp => {
        const spHalf = Math.round(((Number(sp.marks) || 0) / 2) * 100) / 100;
        subPartScores[sp.id] = spHalf;
        subTotal += spHalf;
      });
      subTotal = Math.round(subTotal * 100) / 100;
      setCurrentMarksState(prev => ({
        ...prev,
        [q.id]: {
          ...prev[q.id],
          score: subTotal,
          awardedMarks: subTotal,
          subPartScores
        }
      }));
    } else {
      handleUpdateQuestionScore(q.id, halfScore, maxScore);
    }
  };

  // Autofill zero score for question
  const handleAutoFillQuestionZero = (q: TheoryQuestion) => {
    if (q.hasSubParts && q.subParts && q.subParts.length > 0) {
      const subPartScores: Record<string, number> = {};
      q.subParts.forEach(sp => {
        subPartScores[sp.id] = 0;
      });
      setCurrentMarksState(prev => ({
        ...prev,
        [q.id]: {
          ...prev[q.id],
          score: 0,
          awardedMarks: 0,
          subPartScores
        }
      }));
    } else {
      handleUpdateQuestionScore(q.id, 0, Number(q.marks) || 0);
    }
  };

  // Autofill all questions batch
  const handleAutoFillAllQuestions = (type: 'full' | 'half' | 'zero') => {
    theoryQuestions.forEach(q => {
      if (type === 'full') handleAutoFillQuestionFull(q);
      else if (type === 'half') handleAutoFillQuestionHalf(q);
      else handleAutoFillQuestionZero(q);
    });
  };

  // Update sub-part score with decimal support
  const handleUpdateSubPartScore = (qId: string, partId: string, partScore: number, partMax: number) => {
    const rounded = isNaN(partScore) ? 0 : Math.round(partScore * 100) / 100;
    const safePartScore = Math.min(Math.max(0, rounded), partMax);
    setCurrentMarksState(prev => {
      const existingSubPartScores = prev[qId]?.subPartScores || {};
      const updatedSubPartScores = {
        ...existingSubPartScores,
        [partId]: safePartScore
      };
      // Recalculate parent question total score
      const newTotal = Math.round(Object.values(updatedSubPartScores).reduce((sum, val) => sum + (Number(val) || 0), 0) * 100) / 100;
      return {
        ...prev,
        [qId]: {
          ...prev[qId],
          score: newTotal,
          awardedMarks: newTotal,
          subPartScores: updatedSubPartScores
        }
      };
    });
  };

  // Calculate live total theory score (rounded to 2 decimal places)
  const calculatedTheoryTotal = useMemo(() => {
    const sum = Object.values(currentMarksState).reduce((acc, item) => acc + (Number(item?.score ?? item?.awardedMarks) || 0), 0);
    return Math.round(sum * 100) / 100;
  }, [currentMarksState]);

  // Save marks for student
  const handleSaveMarks = async (moveToNext: boolean = false) => {
    if (!activeResult || !token) return;
    setIsSaving(true);

    try {
      const res = await fetch(`/api/teacher/results/${activeResult.id}/mark-theory`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          theoryMarks: currentMarksState,
          marks: currentMarksState,
          overallFeedback: overallFeedback.trim()
        })
      });

      if (res.ok) {
        const data = await res.json();
        addToast(`Theory marks saved for ${getCandidateDisplayName(activeResult)} (Theory: ${data.result.theoryScore} pts)!`, 'success');
        await onRefreshResults();

        if (moveToNext) {
          if (currentResultIdx < filteredResults.length - 1) {
            handleOpenMarking(filteredResults[currentResultIdx + 1]);
          } else {
            addToast('All students in this broadsheet view have been marked!', 'info');
            setActiveMarkingResultId(null);
          }
        }
      } else {
        const err = await res.json();
        addToast(err.error || 'Failed to save theory marks', 'error');
      }
    } catch (e: any) {
      addToast(e.message || 'Connection error while saving marks', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header / Exam Selector Bar */}
      <div className="bg-white rounded-xl border border-neutral-200 p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-neutral-900">Theory Marking Broadsheet</h2>
              <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 text-xs font-semibold rounded-full">
                Essay & Theory Assessment
              </span>
            </div>
            <p className="text-xs text-neutral-500 mt-0.5">
              Review student written responses, award question-by-question marks, and automatically calculate differentiated broadsheet totals.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {onClose && (
              <button
                onClick={onClose}
                className="px-3 py-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
              >
                Back to Exams
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-neutral-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Exam Selector */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Select Examination Paper
            </label>
            <select
              value={selectedExamId}
              onChange={e => {
                setSelectedExamId(e.target.value);
                setActiveMarkingResultId(null);
              }}
              className="w-full px-3 py-2 bg-neutral-50 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              {theoryExams.length === 0 && (
                <option value="">No Theory or Hybrid Exams available</option>
              )}
              {theoryExams.map(ex => (
                <option key={ex.id} value={ex.id}>
                  {ex.title} ({ex.examType === 'HYBRID' ? 'Hybrid Obj+Theory' : 'Theory Only'})
                </option>
              ))}
            </select>
          </div>

          {/* Search Candidate */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Search Candidate
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search candidate name or ID..."
                className="w-full pl-8 pr-3 py-2 bg-neutral-50 border border-neutral-300 rounded-lg text-xs text-neutral-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Grading Status Filter
            </label>
            <div className="flex rounded-lg border border-neutral-300 overflow-hidden bg-neutral-50 p-0.5">
              {(['ALL', 'PENDING', 'MARKED'] as const).map(tab => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    statusFilter === tab
                      ? 'bg-white text-indigo-700 font-semibold shadow-2xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {tab === 'ALL' ? 'All Candidates' : tab === 'PENDING' ? 'Pending' : 'Graded'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Broadsheet Summary Banner */}
      {currentExam && (
        <div className="bg-gradient-to-r from-indigo-50 via-white to-neutral-50 border border-indigo-100 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-lg">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-neutral-900 text-sm">{currentExam.title}</div>
              <div className="text-neutral-500">
                Type: <strong className="text-neutral-700">{currentExam.examType}</strong> | 
                Objective Max: <strong className="text-neutral-700">{examTotalObjectiveMarks} pts</strong> | 
                Theory Max: <strong className="text-neutral-700">{examTotalTheoryMarks} pts</strong> | 
                Combined Total: <strong className="text-indigo-700 font-bold">{examCombinedTotalMarks} pts</strong>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] text-neutral-500 uppercase tracking-wider font-semibold">Submissions</div>
              <div className="text-sm font-bold text-neutral-900">{examResults.length} Candidate(s)</div>
            </div>
            <div className="h-8 w-px bg-neutral-200" />
            <div className="text-right">
              <div className="text-[11px] text-neutral-500 uppercase tracking-wider font-semibold">Marked / Graded</div>
              <div className="text-sm font-bold text-emerald-600">
                {examResults.filter(r => r.isTheoryMarked).length} / {examResults.length}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Broadsheet Candidate Table */}
      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden shadow-2xs">
        <div className="p-4 border-b border-neutral-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-900">
            Candidate Scores & Theory Grading Ledger ({filteredResults.length})
          </h3>
          <span className="text-xs text-neutral-500">
            Scores differentiated by section (Objective vs Theory vs Total)
          </span>
        </div>

        {filteredResults.length === 0 ? (
          <div className="p-12 text-center text-neutral-500 text-sm">
            No submissions found matching your filters for this exam.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4 text-center">Objective Score</th>
                  <th className="py-3 px-4 text-center">Theory Score</th>
                  <th className="py-3 px-4 text-center">Combined Total</th>
                  <th className="py-3 px-4 text-center">Percentage</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredResults.map((r, idx) => {
                  const isMarked = r.isTheoryMarked === true;
                  const totalPossible = Math.round((Number(r.totalPossible) || examCombinedTotalMarks || 1) * 100) / 100;
                  const totalScoreVal = Math.round(Number(r.score ?? 0) * 100) / 100;
                  const objScoreVal = Math.round(Number(r.objectiveScore ?? r.score ?? 0) * 100) / 100;
                  const theoryScoreVal = Math.round(Number(r.theoryScore ?? 0) * 100) / 100;
                  const percent = totalPossible > 0 ? Math.round(((totalScoreVal / totalPossible) * 100) * 10) / 10 : 0;
                  const displayName = getCandidateDisplayName(r);
                  const admissionNo = getCandidateAdmissionNumber(r);

                  return (
                    <tr 
                      key={r.id} 
                      className={`hover:bg-neutral-50/80 transition-colors ${
                        activeMarkingResultId === String(r.id) ? 'bg-indigo-50/50 ring-1 ring-inset ring-indigo-200' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono text-neutral-400">{idx + 1}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-neutral-900">{displayName}</div>
                        <div className="text-[11px] text-neutral-500 font-mono">{admissionNo}</div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {currentExam?.examType === 'THEORY_ONLY' ? (
                          <span className="text-neutral-400 italic">N/A (Theory Only)</span>
                        ) : (
                          <span className="font-semibold text-neutral-800">
                            {objScoreVal} <span className="text-neutral-400 font-normal">/ {examTotalObjectiveMarks}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {isMarked ? (
                          <span className="font-bold text-indigo-700">
                            {theoryScoreVal} <span className="text-neutral-400 font-normal">/ {examTotalTheoryMarks}</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded font-medium text-[11px]">
                            Pending Grading
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-bold text-sm text-neutral-900">
                          {totalScoreVal}
                          <span className="text-xs text-neutral-400 font-normal"> / {examCombinedTotalMarks}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-semibold">
                        <span className={percent >= (currentExam?.passMark || 50) ? 'text-emerald-600' : 'text-red-600'}>
                          {percent}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {isMarked ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[11px]">
                            <CheckCircle2 className="w-3 h-3" />
                            Graded
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold text-[11px]">
                            <Clock className="w-3 h-3" />
                            Needs Review
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenMarking(r)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors shadow-2xs ${
                            isMarked
                              ? 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                              : 'bg-indigo-600 text-white hover:bg-indigo-700'
                          }`}
                        >
                          {isMarked ? 'Edit Marks' : 'Mark Paper'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Interactive Marking Drawer / Modal for Active Candidate */}
      {activeResult && currentExam && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-neutral-200 overflow-hidden my-auto">
            {/* Header: Candidate Info & Navigation */}
            <div className="px-5 py-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3 bg-neutral-50/80">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
                  {getCandidateDisplayName(activeResult).charAt(0) || 'C'}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-neutral-900">{getCandidateDisplayName(activeResult)}</h3>
                    <span className="text-xs font-mono text-neutral-500 font-semibold bg-neutral-100 px-2 py-0.5 rounded border border-neutral-200">
                      {getCandidateAdmissionNumber(activeResult)}
                    </span>
                  </div>
                  <div className="text-xs text-neutral-500">
                    Candidate {currentResultIdx + 1} of {filteredResults.length} | Submitted: {new Date(activeResult.submittedAt || Date.now()).toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Prev / Next controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentResultIdx <= 0}
                  onClick={() => handleOpenMarking(filteredResults[currentResultIdx - 1])}
                  className="p-1.5 border border-neutral-300 rounded-lg hover:bg-neutral-100 disabled:opacity-40 text-neutral-700"
                  title="Previous Student"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-semibold text-neutral-600 px-1">
                  {currentResultIdx + 1} / {filteredResults.length}
                </span>
                <button
                  type="button"
                  disabled={currentResultIdx >= filteredResults.length - 1}
                  onClick={() => handleOpenMarking(filteredResults[currentResultIdx + 1])}
                  className="p-1.5 border border-neutral-300 rounded-lg hover:bg-neutral-100 disabled:opacity-40 text-neutral-700"
                  title="Next Student"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <div className="h-6 w-px bg-neutral-300 mx-1" />
                <button
                  type="button"
                  onClick={() => setActiveMarkingResultId(null)}
                  className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100"
                  title="Close Marking"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Score Sticky Summary Bar */}
            <div className="bg-indigo-900 text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-4 flex-wrap">
                {currentExam.examType === 'HYBRID' && (
                  <div>
                    <span className="text-indigo-200">Objective Section: </span>
                    <strong className="text-white font-bold">
                      {Math.round(Number(activeResult.objectiveScore ?? activeResult.score ?? 0) * 100) / 100} / {examTotalObjectiveMarks} pts
                    </strong>
                  </div>
                )}
                <div>
                  <span className="text-indigo-200">Theory Section Awarded: </span>
                  <strong className="text-emerald-300 font-bold text-sm">
                    {calculatedTheoryTotal} / {examTotalTheoryMarks} pts
                  </strong>
                </div>
                <div>
                  <span className="text-indigo-200">Combined Unified Total: </span>
                  <strong className="text-white font-bold text-sm bg-indigo-800/80 px-2.5 py-1 rounded-md border border-indigo-700">
                    {Math.round(((currentExam.examType === 'HYBRID' ? Number(activeResult.objectiveScore ?? activeResult.score ?? 0) : 0) + calculatedTheoryTotal) * 100) / 100} / {examCombinedTotalMarks} pts
                  </strong>
                </div>
              </div>

              {/* Batch Autofill Bar */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-indigo-300 text-[11px] font-medium mr-1">Batch Fill:</span>
                <button
                  type="button"
                  onClick={() => handleAutoFillAllQuestions('full')}
                  className="px-2.5 py-1 text-[11px] font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/40 rounded-lg transition-colors"
                  title="Auto fill full score for all questions"
                >
                  Auto Full All ({examTotalTheoryMarks} pts)
                </button>
                <button
                  type="button"
                  onClick={() => handleAutoFillAllQuestions('half')}
                  className="px-2.5 py-1 text-[11px] font-bold bg-indigo-500/30 hover:bg-indigo-500/40 text-indigo-200 border border-indigo-400/40 rounded-lg transition-colors"
                  title="Auto fill half score for all questions"
                >
                  Auto Half All
                </button>
                <button
                  type="button"
                  onClick={() => handleAutoFillAllQuestions('zero')}
                  className="px-2 py-1 text-[11px] font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/40 rounded-lg transition-colors"
                  title="Reset all questions to 0"
                >
                  Reset All to 0
                </button>
              </div>
            </div>

            {/* Body: Questions & Student Responses */}
            <div className="p-5 overflow-y-auto space-y-6 flex-1 bg-neutral-50/50">
              {theoryQuestions.map((q, qIdx) => {
                const studentResponse: StudentTheoryResponse | undefined = activeResult.theoryResponses?.[q.id];
                const marksData = currentMarksState[q.id] || { score: 0, subPartScores: {}, feedback: '' };
                const subParts = q.subParts || [];
                const hasAttempted = studentResponse && (studentResponse.text?.trim() || Object.keys(studentResponse.subPartTexts || {}).length > 0);

                return (
                  <div
                    key={q.id || qIdx}
                    className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 shadow-2xs space-y-4"
                  >
                    {/* Question Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-base text-neutral-900">
                          Question {q.questionNumber || qIdx + 1}
                        </span>
                        {q.isCompulsory ? (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[11px] font-bold rounded">
                            COMPULSORY
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-neutral-100 text-neutral-600 text-[11px] font-medium rounded">
                            Optional
                          </span>
                        )}
                        {!hasAttempted && (
                          <span className="px-2 py-0.5 bg-rose-50 text-rose-600 text-[11px] font-medium rounded border border-rose-200">
                            Not Attempted by Candidate
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-neutral-500">Max Possible:</span>
                        <span className="text-xs font-bold text-neutral-900 bg-neutral-100 px-2 py-0.5 rounded">
                          {q.marks} pts
                        </span>
                      </div>
                    </div>

                    {/* Teacher's Question Prompt */}
                    <div className="text-xs text-neutral-800 bg-neutral-50 rounded-lg p-3 border border-neutral-200/60">
                      <div className="font-semibold text-neutral-600 mb-1 text-[11px] uppercase tracking-wider">Question Prompt:</div>
                      <RichTextDisplay
                        content={q.content || '<em>No prompt text provided</em>'}
                        className="text-xs text-neutral-800"
                      />
                    </div>

                    {/* Student Written Response */}
                    {!q.hasSubParts ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                            Candidate's Response:
                          </label>
                        </div>
                        <div className="p-3.5 bg-amber-50/30 border border-amber-200/60 rounded-lg text-xs text-neutral-900 min-h-[80px]">
                          {studentResponse?.text ? (
                            <RichTextDisplay
                              content={studentResponse.text}
                              className="text-xs text-neutral-900 whitespace-pre-wrap"
                            />
                          ) : (
                            <span className="text-neutral-400 italic">Candidate left this question blank.</span>
                          )}
                        </div>

                        {/* Direct Question Score Input & Autofill Buttons */}
                        <div className="space-y-3 pt-3 border-t border-neutral-150">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            {/* Prominent Autofill Full / Half Buttons */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-neutral-600 uppercase mr-1">Auto Fill:</span>
                              <button
                                type="button"
                                onClick={() => handleAutoFillQuestionFull(q)}
                                className="px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors shadow-2xs flex items-center gap-1"
                                title={`Award full ${q.marks} points`}
                              >
                                <span>✓ Auto Full ({q.marks} pts)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAutoFillQuestionHalf(q)}
                                className="px-3 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors shadow-2xs flex items-center gap-1"
                                title={`Award half ${Math.round((Number(q.marks) / 2) * 100) / 100} points`}
                              >
                                <span>½ Auto Half ({Math.round((Number(q.marks) / 2) * 100) / 100} pts)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAutoFillQuestionZero(q)}
                                className="px-2.5 py-1.5 text-xs font-semibold bg-neutral-200 hover:bg-neutral-300 text-neutral-700 rounded-lg transition-colors"
                                title="Award 0 points"
                              >
                                0 pts
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              <label className="text-xs font-bold text-neutral-800">
                                Exact Awarded Score:
                              </label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min="0"
                                  max={q.marks}
                                  step="any"
                                  value={marksData.score ?? ''}
                                  onChange={e => handleUpdateQuestionScore(q.id, Number(e.target.value), Number(q.marks))}
                                  placeholder="0.0"
                                  className="w-22 px-2.5 py-1.5 border-2 border-indigo-600 rounded-lg text-sm text-center font-bold text-neutral-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none shadow-2xs bg-white"
                                />
                                <span className="text-xs font-bold text-neutral-600">/ {q.marks} pts</span>
                              </div>
                            </div>
                          </div>

                          {/* Optional Question Feedback for Teacher */}
                          <div className="pt-2 border-t border-neutral-100 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <label className="text-[11px] font-bold text-neutral-700 uppercase tracking-wider flex items-center gap-1.5">
                                <span>✍️ Question Feedback / Teacher Remarks (Optional):</span>
                              </label>
                              {marksData.feedback && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateQuestionFeedback(q.id, '')}
                                  className="text-[10px] text-rose-500 hover:text-rose-700 font-semibold"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                            <textarea
                              rows={2}
                              value={marksData.feedback || ''}
                              onChange={e => handleUpdateQuestionFeedback(q.id, e.target.value)}
                              placeholder="Enter constructive remarks, corrections, or praise for this question..."
                              className="w-full text-xs p-2.5 rounded-lg border border-neutral-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-neutral-50/50 font-sans placeholder:text-neutral-400"
                            />
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] text-neutral-400 font-medium">Quick suggestions:</span>
                              {['Excellent explanation!', 'Good effort, but incomplete reasoning.', 'Well articulated and accurate.', 'Needs more detail and examples.', 'Calculation slip in final working.'].map((tip) => (
                                <button
                                  key={tip}
                                  type="button"
                                  onClick={() => handleUpdateQuestionFeedback(q.id, marksData.feedback ? `${marksData.feedback} ${tip}` : tip)}
                                  className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-100 hover:bg-indigo-50 hover:text-indigo-700 text-neutral-600 border border-neutral-200 transition-colors"
                                >
                                  + {tip}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Multi-part Sub-Questions (1a, 1b...) */
                      <div className="space-y-4 pt-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                            Sub-parts Evaluation:
                          </div>
                          {/* Sub-parts Batch Autofill */}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleAutoFillQuestionFull(q)}
                              className="px-2.5 py-1 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-md transition-colors"
                            >
                              Auto Full All Sub-parts ({q.marks} pts)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAutoFillQuestionHalf(q)}
                              className="px-2.5 py-1 text-[11px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors"
                            >
                              Auto Half All Sub-parts
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAutoFillQuestionZero(q)}
                              className="px-2 py-1 text-[11px] font-semibold bg-neutral-200 hover:bg-neutral-300 text-neutral-700 rounded-md transition-colors"
                            >
                              Reset
                            </button>
                          </div>
                        </div>

                        {subParts.map((sp, pIdx) => {
                          const partAns = studentResponse?.subPartTexts?.[sp.id];
                          const partScore = marksData.subPartScores?.[sp.id] ?? 0;
                          const spMax = Number(sp.marks) || 0;
                          const spHalf = Math.round((spMax / 2) * 100) / 100;

                          return (
                            <div key={sp.id || pIdx} className="bg-neutral-50/70 border border-neutral-200 rounded-lg p-3 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-xs text-neutral-900 bg-white px-2 py-0.5 rounded border border-neutral-200 uppercase">
                                  Part {q.questionNumber || qIdx + 1}{sp.label} ({sp.marks} pts)
                                </span>

                                <div className="flex items-center gap-2 flex-wrap">
                                  {/* Subpart quick autofill */}
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateSubPartScore(q.id, sp.id, spMax, spMax)}
                                      className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded border border-emerald-300 transition-colors"
                                    >
                                      Full ({spMax})
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateSubPartScore(q.id, sp.id, spHalf, spMax)}
                                      className="px-2 py-0.5 text-[10px] font-bold bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded border border-indigo-300 transition-colors"
                                    >
                                      Half ({spHalf})
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateSubPartScore(q.id, sp.id, 0, spMax)}
                                      className="px-1.5 py-0.5 text-[10px] font-semibold bg-neutral-200 hover:bg-neutral-300 text-neutral-700 rounded transition-colors"
                                    >
                                      0
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <label className="text-xs font-semibold text-neutral-600">Score:</label>
                                    <input
                                      type="number"
                                      min="0"
                                      max={sp.marks}
                                      step="any"
                                      value={partScore ?? ''}
                                      onChange={e => handleUpdateSubPartScore(q.id, sp.id, Number(e.target.value), Number(sp.marks))}
                                      placeholder="0.0"
                                      className="w-18 px-2 py-1 border-2 border-indigo-600 rounded-md text-xs text-center font-bold text-neutral-900 focus:ring-1 focus:ring-indigo-500 focus:outline-none bg-white"
                                    />
                                    <span className="text-xs text-neutral-500">/ {sp.marks} pts</span>
                                  </div>
                                </div>
                              </div>

                              <div className="text-xs text-neutral-700">
                                <strong>Prompt:</strong> {sp.content || '<em>Sub-question text</em>'}
                              </div>

                              <div className="p-2.5 bg-white border border-neutral-200 rounded text-xs text-neutral-900 min-h-[50px]">
                                {partAns ? (
                                  <RichTextDisplay
                                    content={partAns}
                                    className="text-xs text-neutral-900 whitespace-pre-wrap"
                                  />
                                ) : (
                                  <span className="text-neutral-400 italic">No answer submitted for this part.</span>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        <div className="flex items-center justify-end gap-2 text-xs font-semibold text-neutral-700 pt-1">
                          <span>Total Question {q.questionNumber || qIdx + 1} Marks:</span>
                          <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-200 text-indigo-900 rounded font-bold">
                            {marksData.score} / {q.marks} pts
                          </span>
                        </div>

                        {/* Optional Question Feedback for Teacher (Sub-parts question) */}
                        <div className="pt-2 border-t border-neutral-150 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-bold text-neutral-700 uppercase tracking-wider flex items-center gap-1.5">
                              <span>✍️ Question {q.questionNumber || qIdx + 1} Feedback / Remarks (Optional):</span>
                            </label>
                            {marksData.feedback && (
                              <button
                                type="button"
                                onClick={() => handleUpdateQuestionFeedback(q.id, '')}
                                className="text-[10px] text-rose-500 hover:text-rose-700 font-semibold"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                          <textarea
                            rows={2}
                            value={marksData.feedback || ''}
                            onChange={e => handleUpdateQuestionFeedback(q.id, e.target.value)}
                            placeholder="Enter constructive remarks on this multi-part question..."
                            className="w-full text-xs p-2.5 rounded-lg border border-neutral-300 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-neutral-50/50 font-sans placeholder:text-neutral-400"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Overall Examiner Feedback Card */}
              <div className="bg-white border-2 border-indigo-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-lg shadow-2xs">
                      📝
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
                        Overall Candidate Evaluation & Feedback (Optional)
                      </h4>
                      <p className="text-[11px] text-neutral-500">
                        This feedback will be visible on the student's exam broadsheet and answer review report.
                      </p>
                    </div>
                  </div>
                  {overallFeedback && (
                    <button
                      type="button"
                      onClick={() => setOverallFeedback('')}
                      className="text-xs text-rose-500 hover:text-rose-700 font-semibold"
                    >
                      Clear Feedback
                    </button>
                  )}
                </div>

                <textarea
                  rows={3}
                  value={overallFeedback}
                  onChange={e => setOverallFeedback(e.target.value)}
                  placeholder="Enter overall remarks, performance advice, or commendations for this student's theory examination..."
                  className="w-full text-xs sm:text-sm p-3.5 rounded-xl border border-neutral-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 bg-neutral-50/60 placeholder:text-neutral-400 font-sans leading-relaxed"
                />

                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[10px] font-bold text-neutral-400 uppercase">Quick comments:</span>
                  {[
                    'Outstanding work; comprehensive, clear, and well-articulated answers.',
                    'Commendable effort. Solid grasp of core principles with minor slips.',
                    'Satisfactory attempt. Recommend revising key topics and practicing problem solving.',
                    'Good conceptual understanding demonstrated throughout.',
                    'Excellent performance overall. Keep up the brilliant work!'
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setOverallFeedback(prev => prev ? `${prev} ${preset}` : preset)}
                      className="text-[10px] px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 transition-colors font-medium"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Actions: Save, Save & Next */}
            <div className="px-5 py-4 border-t border-neutral-200 bg-white flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setActiveMarkingResultId(null)}
                className="px-4 py-2 border border-neutral-300 text-neutral-700 hover:bg-neutral-50 rounded-xl text-xs font-semibold transition-colors"
              >
                Close Without Saving
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSaveMarks(false)}
                  className="px-4 py-2 bg-neutral-800 hover:bg-neutral-900 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Marks
                </button>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSaveMarks(true)}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-50"
                >
                  <span>Save & Next Student</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
