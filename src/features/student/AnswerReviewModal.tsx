/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, XCircle, HelpCircle, Award, ShieldAlert, 
  Lock, Filter, X, Printer, BookOpen, Clock, AlertCircle, MessageSquare
} from 'lucide-react';
import RichTextDisplay from '../../components/common/RichTextDisplay';

interface QuestionReviewItem {
  index: number;
  id: string;
  type: string;
  content: string;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  marks: number;
  studentAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  isAttempted: boolean;
  explanation?: string;
}

interface TheoryQuestionReviewItem {
  id: string;
  questionNumber: number;
  content?: string;
  text: string;
  marks: number;
  hasSubParts: boolean;
  isCompulsory: boolean;
  studentResponse: string;
  awardedMarks: number;
  feedback?: string;
  subParts?: Array<{
    id: string;
    label: string;
    content?: string;
    text: string;
    marks: number;
    studentResponse: string;
    awardedMarks: number;
  }>;
}

interface ReviewData {
  resultId: string;
  examId: string;
  examTitle: string;
  subjectName: string;
  score: number;
  totalPossible: number;
  percentage: number;
  passMark: number;
  isPassed: boolean;
  submittedAt: string;
  timeSpent: number;
  violations: number;
  stats: {
    total: number;
    correct: number;
    wrong: number;
    unanswered: number;
  };
  questions: QuestionReviewItem[];
  theoryReview?: {
    examType: string;
    theoryScore: number;
    theoryTotalPossible: number;
    isTheoryMarked: boolean;
    markedBy?: string;
    markedAt?: string;
    overallFeedback?: string;
    questions: TheoryQuestionReviewItem[];
  };
}

interface AnswerReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: any;
  token: string | null;
  schoolSettings: any;
  onAskQuestion?: (prefill: { 
    title: string; 
    questionText: string; 
    subjectId?: string;
    subjectName: string; 
    examId?: string;
    examTitle?: string;
    questionIndex?: number;
    topic?: string;
  }) => void;
}

export default function AnswerReviewModal({
  isOpen,
  onClose,
  result,
  token,
  schoolSettings,
  onAskQuestion
}: AnswerReviewModalProps) {
  const [reviewData, setReviewData] = useState<ReviewData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'wrong' | 'correct' | 'unanswered'>('all');
  const [activeSection, setActiveSection] = useState<'OBJECTIVE' | 'THEORY'>('OBJECTIVE');

  useEffect(() => {
    if (reviewData) {
      const hasObj = (reviewData.questions || []).length > 0;
      const hasTheory = Boolean(reviewData.theoryReview?.questions && reviewData.theoryReview.questions.length > 0);
      if (!hasObj && hasTheory) {
        setActiveSection('THEORY');
      } else {
        setActiveSection('OBJECTIVE');
      }
    }
  }, [reviewData]);

  useEffect(() => {
    if (!isOpen || !result) {
      setReviewData(null);
      setErrorMessage(null);
      return;
    }

    const fetchReviewData = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      setFilter('all');

      try {
        const response = await fetch(`/api/student/results/${result.id}/review`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          setReviewData(data);
        } else {
          const errorData = await response.json();
          setErrorMessage(errorData.error || 'Failed to load examination answer review.');
        }
      } catch (err: any) {
        setErrorMessage('Network error while fetching examination answers. Please check your connectivity.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchReviewData();
  }, [isOpen, result, token]);

  if (!isOpen || !result) return null;

  const filteredQuestions = (reviewData?.questions || []).filter(q => {
    if (filter === 'wrong') return !q.isCorrect;
    if (filter === 'correct') return q.isCorrect;
    if (filter === 'unanswered') return !q.isAttempted;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between gap-4 bg-slate-50/60 shrink-0">
          <div className="space-y-1 max-w-xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-[#2563EB] px-2.5 py-0.5 rounded-full">
                {result.subjectName || reviewData?.subjectName || 'Subject Examination'}
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Answer Review & Solution Guide
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
              {result.examTitle || reviewData?.examTitle || 'Examination Review'}
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Submitted: {new Date(result.submittedAt).toLocaleString()} • {schoolSettings?.currentSession} Session
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {reviewData && (
              <div className="text-right hidden sm:block">
                <div className="text-lg font-black text-slate-900">
                  {reviewData.score} <span className="text-xs font-semibold text-slate-500">/ {reviewData.totalPossible}</span>
                </div>
                <span className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-md ${
                  reviewData.isPassed 
                    ? 'bg-emerald-100 text-emerald-800' 
                    : 'bg-rose-100 text-rose-800'
                }`}>
                  {reviewData.isPassed ? <Award size={11} /> : <ShieldAlert size={11} />}
                  {reviewData.percentage}% • {reviewData.isPassed ? 'PASSED' : 'RE-SIT'}
                </span>
              </div>
            )}
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-all cursor-pointer"
              title="Close Review"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          
          {/* Loading State */}
          {isLoading && (
            <div className="py-20 text-center space-y-3 select-none">
              <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-bold text-slate-800">Compiling your question review...</p>
              <p className="text-xs text-slate-400">Retrieving question keys, candidate responses, and answer rationales.</p>
            </div>
          )}

          {/* Error / Restriction State */}
          {!isLoading && errorMessage && (
            <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-2xl space-y-4 max-w-lg mx-auto my-8">
              <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
                <Lock size={22} />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-slate-900">Answer Review Restricted</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {errorMessage}
                </p>
              </div>
              <button
                onClick={onClose}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-xs"
              >
                Return to My Scores Ledger
              </button>
            </div>
          )}

          {/* Review Content */}
          {!isLoading && reviewData && (
            <>
              {/* Scorecard Overview Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 text-center">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider block">Total Questions</span>
                  <span className="text-xl font-black text-slate-900 mt-0.5 block">{reviewData.stats.total}</span>
                  <span className="text-[10px] text-slate-500 font-medium">Assessed Items</span>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 text-center">
                  <span className="text-[10px] font-extrabold uppercase text-emerald-700 tracking-wider block">Correct Answers</span>
                  <span className="text-xl font-black text-emerald-800 mt-0.5 block flex items-center justify-center gap-1">
                    <CheckCircle2 size={18} className="text-emerald-600" />
                    {reviewData.stats.correct}
                  </span>
                  <span className="text-[10px] text-emerald-700 font-medium">{reviewData.percentage}% Accuracy</span>
                </div>

                <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-3.5 text-center">
                  <span className="text-[10px] font-extrabold uppercase text-rose-700 tracking-wider block">Incorrect / Missed</span>
                  <span className="text-xl font-black text-rose-800 mt-0.5 block flex items-center justify-center gap-1">
                    <XCircle size={18} className="text-rose-600" />
                    {reviewData.stats.wrong}
                  </span>
                  <span className="text-[10px] text-rose-700 font-medium">Opportunities</span>
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5 text-center">
                  <span className="text-[10px] font-extrabold uppercase text-amber-700 tracking-wider block">Unanswered</span>
                  <span className="text-xl font-black text-amber-800 mt-0.5 block flex items-center justify-center gap-1">
                    <HelpCircle size={18} className="text-amber-600" />
                    {reviewData.stats.unanswered}
                  </span>
                  <span className="text-[10px] text-amber-700 font-medium">Skipped Questions</span>
                </div>
              </div>

              {/* Section Selector Tab (If exam has both Objective and Theory components) */}
              {reviewData.questions.length > 0 && reviewData.theoryReview?.questions && reviewData.theoryReview.questions.length > 0 && (
                <div className="flex items-center gap-2 p-1.5 bg-slate-100/80 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setActiveSection('OBJECTIVE')}
                    className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      activeSection === 'OBJECTIVE'
                        ? 'bg-white text-indigo-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>Section A: Objective Questions</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      activeSection === 'OBJECTIVE' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {reviewData.questions.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveSection('THEORY')}
                    className={`flex-1 py-2 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      activeSection === 'THEORY'
                        ? 'bg-white text-indigo-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>Section B: Theory / Essay</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      activeSection === 'THEORY' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {reviewData.theoryReview.questions.length}
                    </span>
                  </button>
                </div>
              )}

              {activeSection === 'OBJECTIVE' ? (
                <>
                  {/* Filter Tabs Bar */}
              <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => setFilter('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filter === 'all'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All Questions ({reviewData.stats.total})
                  </button>
                  <button
                    onClick={() => setFilter('wrong')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filter === 'wrong'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-rose-700'
                    }`}
                  >
                    Missed / Incorrect ({reviewData.stats.wrong})
                  </button>
                  <button
                    onClick={() => setFilter('correct')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      filter === 'correct'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-emerald-700'
                    }`}
                  >
                    Correct ({reviewData.stats.correct})
                  </button>
                  {reviewData.stats.unanswered > 0 && (
                    <button
                      onClick={() => setFilter('unanswered')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        filter === 'unanswered'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-amber-700'
                      }`}
                    >
                      Unanswered ({reviewData.stats.unanswered})
                    </button>
                  )}
                </div>

                <span className="text-[11px] text-slate-400 font-medium">
                  Showing {filteredQuestions.length} of {reviewData.questions.length} questions
                </span>
              </div>

              {/* Questions List */}
              <div className="space-y-4">
                {filteredQuestions.length === 0 ? (
                  <div className="p-10 text-center bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                    <p className="text-sm font-bold text-slate-800">
                      {filter === 'wrong' 
                        ? '🎉 Outstanding! Zero incorrect answers.' 
                        : 'No questions matching this filter.'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {filter === 'wrong' 
                        ? 'You answered every question correctly on this assessment!' 
                        : 'Select another filter tab above to view questions.'}
                    </p>
                  </div>
                ) : (
                  filteredQuestions.map((q) => {
                    const isFillIn = q.type === 'FILL_IN_THE_BLANK';
                    const isTrueFalse = q.type === 'TRUE_FALSE';

                    return (
                      <div
                        key={q.id}
                        className={`p-5 rounded-2xl border transition-all ${
                          q.isCorrect
                            ? 'bg-white border-emerald-200/80 shadow-xs'
                            : q.isAttempted
                              ? 'bg-white border-rose-200/90 shadow-xs'
                              : 'bg-white border-amber-200/90 shadow-xs'
                        }`}
                      >
                        {/* Question Status Header */}
                        <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-slate-800">
                              Question {q.index}
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                              {q.type.replace(/_/g, ' ')}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-[#2563EB]">
                              {q.marks} Mark{q.marks > 1 ? 's' : ''}
                            </span>
                          </div>

                          <div>
                            {q.isCorrect ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                <CheckCircle2 size={13} />
                                Correct (+{q.marks})
                              </span>
                            ) : q.isAttempted ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                <XCircle size={13} />
                                Incorrect (0 Marks)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                <HelpCircle size={13} />
                                Unanswered (0 Marks)
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Question Text */}
                        <div className="my-3.5">
                          <RichTextDisplay content={q.content} className="text-sm font-bold text-slate-900 leading-relaxed" />
                        </div>

                        {/* Options Display */}
                        {!isFillIn && (
                          <div className="space-y-2 mt-3">
                            {(isTrueFalse ? ['TRUE', 'FALSE'] : ['A', 'B', 'C', 'D']).map((key) => {
                              let optionText = '';
                              if (isTrueFalse) {
                                optionText = key;
                              } else {
                                const propName = `option${key}` as keyof QuestionReviewItem;
                                optionText = (q[propName] as string) || '';
                              }

                              if (!optionText && !isTrueFalse) return null;

                              // Evaluate correct / chosen states
                              const sAns = q.studentAnswer.toUpperCase();
                              const cAns = q.correctAnswer.toUpperCase();

                              const isThisCorrect = 
                                cAns === key || 
                                (isTrueFalse && ((key === 'TRUE' && (cAns === 'A' || cAns === 'TRUE')) || (key === 'FALSE' && (cAns === 'B' || cAns === 'FALSE'))));

                              const isThisChosen = 
                                sAns === key || 
                                (isTrueFalse && ((key === 'TRUE' && (sAns === 'A' || sAns === 'TRUE')) || (key === 'FALSE' && (sAns === 'B' || sAns === 'FALSE'))));

                              let itemStyle = 'bg-slate-50/80 border-slate-200 text-slate-700';
                              let badge = null;

                              if (isThisCorrect) {
                                itemStyle = 'bg-emerald-50/90 border-2 border-emerald-500 text-emerald-950 font-bold';
                                badge = (
                                  <span className="text-[11px] font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md flex items-center gap-1">
                                    <CheckCircle2 size={12} />
                                    {isThisChosen ? 'Your Choice (Correct)' : 'Correct Answer'}
                                  </span>
                                );
                              } else if (isThisChosen) {
                                itemStyle = 'bg-rose-50/90 border-2 border-rose-400 text-rose-950 font-semibold';
                                badge = (
                                  <span className="text-[11px] font-extrabold text-rose-800 bg-rose-100 border border-rose-300 px-2 py-0.5 rounded-md flex items-center gap-1">
                                    <XCircle size={12} />
                                    Your Selection (Wrong)
                                  </span>
                                );
                              }

                              return (
                                <div
                                  key={key}
                                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${itemStyle}`}
                                >
                                  <div className="flex items-center gap-3">
                                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-extrabold text-xs shrink-0 ${
                                      isThisCorrect 
                                        ? 'bg-emerald-600 text-white' 
                                        : isThisChosen 
                                          ? 'bg-rose-600 text-white' 
                                          : 'bg-slate-200 text-slate-700'
                                    }`}>
                                      {key}
                                    </span>
                                    <span className="leading-snug">{optionText}</span>
                                  </div>
                                  {badge}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Fill-in-the-blank comparison */}
                        {isFillIn && (
                          <div className="space-y-2 mt-3 text-xs">
                            <div className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                              q.isCorrect 
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-950' 
                                : 'bg-rose-50 border-rose-300 text-rose-950'
                            }`}>
                              <div>
                                <span className="font-extrabold block uppercase text-[10px] text-slate-500">Your Submitted Answer:</span>
                                <span className="font-bold text-sm">
                                  {q.studentAnswer || '(No answer written)'}
                                </span>
                              </div>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                q.isCorrect ? 'bg-emerald-200 text-emerald-900' : 'bg-rose-200 text-rose-900'
                              }`}>
                                {q.isCorrect ? 'Correct' : 'Incorrect'}
                              </span>
                            </div>

                            {!q.isCorrect && (
                              <div className="p-3 rounded-xl border border-emerald-300 bg-emerald-50/70 text-emerald-950">
                                <span className="font-extrabold block uppercase text-[10px] text-emerald-700">Expected Correct Answer:</span>
                                <span className="font-bold text-sm">{q.correctAnswer}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Teacher Explanation Rationale */}
                        {q.explanation && (
                          <div className="mt-3.5 p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-xl text-xs text-blue-900 flex items-start gap-2.5">
                            <div className="w-5 h-5 rounded-md bg-blue-200 text-blue-800 flex items-center justify-center shrink-0 mt-0.5">
                              💡
                            </div>
                            <div className="space-y-0.5 flex-1">
                              <span className="font-extrabold text-[11px] uppercase tracking-wider text-[#2563EB] block">Teacher Explanation / Solution Rationale:</span>
                              <RichTextDisplay content={q.explanation} className="leading-relaxed text-blue-950 font-medium" />
                            </div>
                          </div>
                        )}

                        {/* Ask Teacher Inquiry Action */}
                        {onAskQuestion && (
                          <div className="mt-3 pt-2.5 border-t border-slate-150 flex items-center justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                const plainQuestion = q.content.replace(/<[^>]+>/g, '').trim().slice(0, 65);
                                onAskQuestion({
                                  title: `Help with Question ${q.index}: ${plainQuestion}...`,
                                  questionText: `<p><strong>Exam Question:</strong> ${q.content}</p><p><strong>My Attempt:</strong> ${q.studentAnswer || 'Unanswered'}</p><p><strong>Correct Answer:</strong> ${q.correctAnswer}</p><p><strong>My Question for Teacher:</strong> Please explain how this is solved...</p>`,
                                  subjectId: (reviewData as any)?.subjectId,
                                  subjectName: reviewData?.subjectName || 'Academic Question',
                                  examId: reviewData?.examId,
                                  examTitle: reviewData?.examTitle,
                                  questionIndex: q.index
                                });
                                onClose();
                              }}
                              className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-indigo-50 border border-indigo-200 transition-colors cursor-pointer"
                            >
                              <MessageSquare size={13} />
                              Ask Teacher about Question {q.index}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            /* Theory & Essay Question Review */
            <div className="space-y-6 pt-2">
              <div className="p-4 bg-indigo-50/80 border border-indigo-200 rounded-2xl flex items-center justify-between flex-wrap gap-3">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 block">Theory Assessment Overview</span>
                  <h4 className="text-sm font-black text-indigo-950 mt-0.5">
                    {reviewData.theoryReview?.isTheoryMarked ? 'Teacher Evaluation Completed' : 'Teacher Evaluation Pending'}
                  </h4>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-[10px] text-indigo-600 font-bold block uppercase">Awarded Theory Marks</span>
                    <span className="text-xl font-black text-indigo-900">
                      {reviewData.theoryReview?.theoryScore ?? 0} / {reviewData.theoryReview?.theoryTotalPossible ?? 0}
                    </span>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    reviewData.theoryReview?.isTheoryMarked
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                  }`}>
                    {reviewData.theoryReview?.isTheoryMarked ? 'Graded' : 'Awaiting Grading'}
                  </span>
                </div>
              </div>

              {/* Overall Examiner Feedback Card */}
              {reviewData.theoryReview?.overallFeedback && (
                <div className="p-4 bg-gradient-to-r from-amber-50 to-orange-50/60 border border-amber-200/90 rounded-2xl flex items-start gap-3 shadow-2xs">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center text-base shrink-0 mt-0.5">
                    📝
                  </div>
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-amber-900 block">
                        Overall Examiner Evaluation & Feedback:
                      </span>
                      {reviewData.theoryReview.markedBy && (
                        <span className="text-[10px] font-medium text-amber-700">
                          Evaluated by: {reviewData.theoryReview.markedBy}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-amber-950 leading-relaxed whitespace-pre-wrap">
                      {reviewData.theoryReview.overallFeedback}
                    </p>
                  </div>
                </div>
              )}

              {(!reviewData.theoryReview?.questions || reviewData.theoryReview.questions.length === 0) ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-150">
                  <BookOpen size={32} className="mx-auto text-slate-400 mb-2" />
                  <p className="text-sm font-bold text-slate-700">No theory questions configured for this examination paper.</p>
                </div>
              ) : (
                reviewData.theoryReview.questions.map((tq) => {
                  const questionText = tq.content || tq.text || '';
                  const hasHtmlPrompt = /<[a-z][\s\S]*>/i.test(questionText);
                  const studentAns = tq.studentResponse || '';
                  const hasHtmlAns = /<[a-z][\s\S]*>/i.test(studentAns);
                  const wordCount = studentAns ? studentAns.replace(/<[^>]+>/g, '').trim().split(/\s+/).filter(Boolean).length : 0;

                  return (
                    <div key={tq.id} className="p-5 bg-white border border-slate-200 rounded-2xl space-y-4 shadow-xs">
                      {/* Question Header & Scores */}
                      <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-900">
                            Question {tq.questionNumber}
                          </span>
                          {tq.isCompulsory ? (
                            <span className="px-2 py-0.5 bg-rose-100 text-rose-700 text-[10px] font-bold rounded-md">
                              Compulsory
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-medium rounded-md">
                              Optional
                            </span>
                          )}
                          <span className="px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-md">
                            {tq.marks} Mark{tq.marks !== 1 ? 's' : ''}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-slate-600">Marks Awarded:</span>
                          <span className={`px-3 py-1 border rounded-xl text-xs font-black ${
                            Number(tq.awardedMarks) > 0
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}>
                            {tq.awardedMarks ?? 0} / {tq.marks}
                          </span>
                        </div>
                      </div>

                      {/* Full Question Text / Prompt */}
                      <div className="p-3.5 bg-slate-50/90 rounded-xl border border-slate-200">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1.5">
                          Full Question Prompt:
                        </span>
                        <RichTextDisplay
                          content={questionText || '(No question text provided)'}
                          className="text-sm font-semibold text-slate-900 leading-relaxed"
                        />
                      </div>

                      {/* Sub-parts if any */}
                      {tq.hasSubParts && tq.subParts && tq.subParts.length > 0 ? (
                        <div className="space-y-3 pt-1">
                          <div className="text-[11px] font-black uppercase tracking-wider text-indigo-900">
                            Sub-Questions & Written Answers:
                          </div>
                          {tq.subParts.map((sp) => {
                            const spPrompt = sp.content || sp.text || '';
                            const spAns = sp.studentResponse || '';
                            const spWordCount = spAns ? spAns.replace(/<[^>]+>/g, '').trim().split(/\s+/).filter(Boolean).length : 0;

                            return (
                              <div key={sp.id} className="p-4 bg-slate-50/70 rounded-xl border border-slate-200 space-y-2.5">
                                <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                                  <span className="font-extrabold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                                    Part ({sp.label || ''}): {sp.marks} Mark{sp.marks !== 1 ? 's' : ''}
                                  </span>
                                  <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                    Awarded: {sp.awardedMarks ?? 0} / {sp.marks} Marks
                                  </span>
                                </div>

                                {/* Subpart Prompt */}
                                <div className="text-xs text-slate-700">
                                  <RichTextDisplay content={spPrompt} className="text-xs text-slate-800 font-semibold" />
                                </div>

                                {/* Student Written Answer */}
                                <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs text-slate-800 shadow-2xs">
                                  <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100 text-[10px] text-slate-400 font-semibold uppercase">
                                    <span>Your Written Answer for Part ({sp.label}):</span>
                                    {spAns && <span>{spWordCount} words</span>}
                                  </div>
                                  {spAns ? (
                                    <RichTextDisplay content={spAns} className="text-xs text-slate-900 leading-relaxed font-medium" />
                                  ) : (
                                    <span className="italic text-slate-400 font-normal">
                                      (Candidate left Part {sp.label} blank - no answer written)
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        /* Single Complete Written Response Block */
                        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-800 shadow-2xs space-y-2">
                          <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/70 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                            <span>Your Complete Written Answer:</span>
                            {studentAns && (
                              <span className="text-slate-400 font-normal normal-case text-xs">
                                {wordCount} word{wordCount !== 1 ? 's' : ''} typed
                              </span>
                            )}
                          </div>
                          {studentAns ? (
                            <RichTextDisplay content={studentAns} className="text-xs sm:text-sm text-slate-900 leading-relaxed font-medium pt-1" />
                          ) : (
                            <div className="py-2 text-slate-400 italic">
                              (Candidate left this question blank - no answer submitted)
                            </div>
                          )}
                        </div>
                      )}

                      {/* Examiner Per-Question Feedback */}
                      {tq.feedback && (
                        <div className="p-3.5 bg-amber-50/90 border border-amber-200 rounded-xl text-xs flex items-start gap-2.5 shadow-2xs">
                          <span className="text-amber-700 text-base shrink-0">✍️</span>
                          <div className="space-y-0.5 flex-1">
                            <span className="font-extrabold text-[11px] uppercase tracking-wider text-amber-900 block">
                              Teacher / Examiner Question Remarks:
                            </span>
                            <RichTextDisplay content={tq.feedback} className="text-amber-950 font-medium leading-relaxed" />
                          </div>
                        </div>
                      )}

                      {/* Ask Teacher Action for Theory Question */}
                      {onAskQuestion && (
                        <div className="pt-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              const plainPrompt = (questionText || '').replace(/<[^>]+>/g, '').trim().slice(0, 65);
                              onAskQuestion({
                                title: `Inquiry on Theory Question ${tq.questionNumber}: ${plainPrompt}...`,
                                questionText: `<p><strong>Exam Theory Question:</strong> ${questionText}</p><p><strong>My Answer:</strong> ${studentAns || 'None'}</p><p><strong>Question for Teacher:</strong> Could you please explain how to solve this?</p>`,
                                subjectId: (reviewData as any)?.subjectId,
                                subjectName: reviewData?.subjectName || 'Theory Exam',
                                examId: reviewData?.examId,
                                examTitle: reviewData?.examTitle,
                                questionIndex: tq.questionNumber
                              });
                              onClose();
                            }}
                            className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-indigo-50 border border-indigo-200 transition-colors cursor-pointer"
                          >
                            <MessageSquare size={13} />
                            Ask Teacher about Question {tq.questionNumber}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </>
      )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/70 shrink-0">
          <div className="text-xs text-slate-500 font-medium">
            Nigerian Educational CBT Testing Engine • Verified Transcripts
          </div>
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-sm"
          >
            Close Review
          </button>
        </div>

      </div>
    </div>
  );
}
