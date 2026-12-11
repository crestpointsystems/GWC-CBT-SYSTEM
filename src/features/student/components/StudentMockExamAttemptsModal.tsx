import React, { useState, useEffect } from 'react';
import { 
  X, Award, Clock, Calendar, CheckCircle, XCircle, 
  RotateCcw, Lock, Unlock, AlertCircle, HelpCircle, 
  ChevronRight, Play, Maximize2, ShieldCheck, Sparkles
} from 'lucide-react';
import { MockExam, MockExamResult } from '../../../types';
import RichTextDisplay from '../../../components/common/RichTextDisplay';

interface StudentMockExamAttemptsModalProps {
  isOpen: boolean;
  onClose: () => void;
  mockExam: MockExam | null;
  token: string | null;
  user: any;
  onStartPractice?: (exam: MockExam, mode: 'tab' | 'cbt') => void;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export const StudentMockExamAttemptsModal: React.FC<StudentMockExamAttemptsModalProps> = ({
  isOpen,
  onClose,
  mockExam,
  token,
  user,
  onStartPractice,
  addToast
}) => {
  if (!isOpen || !mockExam) return null;

  const [isLoading, setIsLoading] = useState(true);
  const [examData, setExamData] = useState<any>(mockExam);
  const [attempts, setAttempts] = useState<MockExamResult[]>([]);
  const [canReview, setCanReview] = useState<boolean>(Boolean(mockExam.isClosed || mockExam.allowRetakes));
  const [reviewPolicyMessage, setReviewPolicyMessage] = useState<string>('');
  const [reviewStatus, setReviewStatus] = useState<string>('');
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);

  useEffect(() => {
    fetchAttemptsAndReview();
  }, [mockExam.id, token]);

  const fetchAttemptsAndReview = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/mock-exams/${mockExam.id}/my-attempts`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        if (data.exam) setExamData(data.exam);
        const attList = Array.isArray(data.attempts) ? data.attempts : [];
        setAttempts(attList);
        setCanReview(Boolean(data.canReview));
        setReviewPolicyMessage(data.reviewPolicyMessage || '');
        setReviewStatus(data.reviewStatus || '');
        
        // Default to the latest attempt if available
        if (attList.length > 0) {
          setSelectedAttemptId(attList[0].id);
        }
      } else {
        addToast('Failed to load your mock exam attempts', 'error');
      }
    } catch {
      addToast('Network error while retrieving attempts', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedAttempt = attempts.find(a => a.id === selectedAttemptId) || attempts[0] || null;

  // Performance statistics for this exam
  const totalAttempts = attempts.length;
  const bestScore = totalAttempts > 0 
    ? Math.max(...attempts.map(a => Number(a.score) || 0)) 
    : 0;
  const bestPercentage = totalAttempts > 0 
    ? Math.max(...attempts.map(a => Number(a.percentage) || 0)) 
    : 0;
  const latestPercentage = attempts[0]?.percentage ?? 0;
  const averagePercentage = totalAttempts > 0 
    ? Math.round(attempts.reduce((sum, a) => sum + (Number(a.percentage) || 0), 0) / totalAttempts) 
    : 0;

  const formatDuration = (seconds: number) => {
    if (!seconds || seconds <= 0) return '< 1 min';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins === 0) return `${secs}s`;
    return `${mins}m ${secs > 0 ? `${secs}s` : ''}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden my-auto animate-scale-in">
        
        {/* MODAL HEADER */}
        <div className="p-5 sm:p-6 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600/90 border border-indigo-400/30 flex items-center justify-center shrink-0 shadow-inner">
              <Award size={22} className="text-amber-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 text-white px-2.5 py-0.5 rounded-full backdrop-blur-xs">
                  {examData.subjectName}
                </span>
                {examData.isClosed ? (
                  <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Unlock size={11} /> Closed & Released
                  </span>
                ) : (
                  <span className="text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Clock size={11} /> Active Exam
                  </span>
                )}
                <span className="text-[10px] font-bold bg-white/10 text-slate-200 px-2 py-0.5 rounded-full">
                  {examData.duration} mins • {examData.totalQuestions || examData.questions?.length || 0} Questions
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white mt-1 leading-snug">
                {examData.title}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            title="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {isLoading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-10 h-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-semibold text-slate-500">Loading your attempt history & review data...</p>
            </div>
          ) : attempts.length === 0 ? (
            /* NO ATTEMPTS YET */
            <div className="p-8 sm:p-12 text-center bg-slate-50 rounded-3xl border border-slate-200 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-inner">
                <RotateCcw size={28} />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h3 className="text-base font-bold text-slate-900">No Attempts Recorded Yet</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  You haven't attempted this mock practice exam yet. Start a session now to test your understanding and receive instant scoring!
                </p>
              </div>
              {onStartPractice && (
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() => {
                      onClose();
                      onStartPractice(examData, 'tab');
                    }}
                    className="px-4 py-2 border border-slate-200 hover:bg-white text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs"
                  >
                    Quick Practice
                  </button>
                  <button
                    onClick={() => {
                      onClose();
                      onStartPractice(examData, 'cbt');
                    }}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Play size={13} />
                    Start in CBT Engine
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* HAS ATTEMPTS */
            <div className="space-y-6">
              
              {/* TOP PERFORMANCE METRIC TILES */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    Total Attempts
                  </span>
                  <div className="text-2xl font-black text-slate-900 mt-0.5">
                    {totalAttempts}
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium mt-0.5 block">
                    Recorded submissions
                  </span>
                </div>

                <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                    Personal Best
                  </span>
                  <div className="text-2xl font-black text-emerald-900 mt-0.5">
                    {bestPercentage}%
                  </div>
                  <span className="text-[10px] text-emerald-700 font-medium mt-0.5 block">
                    Score: {bestScore}/{selectedAttempt?.totalPossible || examData.totalQuestions || 0}
                  </span>
                </div>

                <div className="p-4 bg-indigo-50/70 border border-indigo-200/80 rounded-2xl">
                  <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block">
                    Latest Attempt
                  </span>
                  <div className="text-2xl font-black text-indigo-900 mt-0.5">
                    {latestPercentage}%
                  </div>
                  <span className="text-[10px] text-indigo-700 font-medium mt-0.5 block">
                    {attempts[0]?.score}/{attempts[0]?.totalPossible} scored
                  </span>
                </div>

                <div className="p-4 bg-blue-50/70 border border-blue-200/80 rounded-2xl">
                  <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
                    Average Accuracy
                  </span>
                  <div className="text-2xl font-black text-blue-900 mt-0.5">
                    {averagePercentage}%
                  </div>
                  <span className="text-[10px] text-blue-700 font-medium mt-0.5 block">
                    Across {totalAttempts} test runs
                  </span>
                </div>
              </div>

              {/* REVIEW POLICY BANNER */}
              <div className={`p-4 rounded-2xl border flex items-start gap-3 text-xs leading-relaxed ${
                canReview
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50/80 border-amber-200 text-amber-950'
              }`}>
                <div className="shrink-0 mt-0.5">
                  {canReview ? (
                    <ShieldCheck size={18} className="text-emerald-600" />
                  ) : (
                    <Lock size={18} className="text-amber-600" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <span>{canReview ? 'Full Answer Review & Explanations Unlocked' : 'Answer Key Review Locked by Examination Rules'}</span>
                  </div>
                  <p className="mt-0.5 text-slate-600">
                    {reviewPolicyMessage || (canReview 
                      ? 'You can inspect each question, your chosen option, the official key, and detailed pedagogical explanations.'
                      : 'Your score and chosen answers are safely recorded. Official answer keys and explanations will unlock once your teacher closes and releases this exam.')}
                  </p>
                </div>
              </div>

              {/* ATTEMPTS TIMELINE / CAROUSEL SELECTOR */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                    Select Attempt to Review ({attempts.length})
                  </h3>
                  {examData.allowRetakes && !examData.isClosed && onStartPractice && (
                    <button
                      onClick={() => {
                        onClose();
                        onStartPractice(examData, 'tab');
                      }}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw size={12} />
                      Take Another Attempt
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {attempts.map((att, index) => {
                    const isSelected = att.id === selectedAttempt?.id;
                    const attemptNumber = attempts.length - index; // e.g. Attempt 1, 2, 3
                    const isBest = att.percentage === bestPercentage;

                    return (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => setSelectedAttemptId(att.id)}
                        className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between gap-2 ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/50 shadow-xs ring-2 ring-indigo-200'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs text-slate-800">
                              Attempt #{attemptNumber}
                            </span>
                            {isBest && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-200">
                                Best
                              </span>
                            )}
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-black ${
                            att.percentage >= 50 
                              ? 'bg-emerald-100 text-emerald-800' 
                              : 'bg-rose-100 text-rose-800'
                          }`}>
                            {att.percentage}%
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-500 space-y-0.5">
                          <div className="flex items-center gap-1">
                            <Award size={11} className="text-slate-400" />
                            <span>Score: <b>{att.score}/{att.totalPossible}</b></span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock size={11} className="text-slate-400" />
                            <span>Time: {formatDuration(att.timeSpent)}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-slate-400">
                            <Calendar size={10} />
                            <span>{new Date(att.submittedAt).toLocaleDateString()} {new Date(att.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* DETAILED QUESTION-BY-QUESTION AUDIT FOR SELECTED ATTEMPT */}
              {selectedAttempt && (
                <div className="space-y-4 pt-2 border-t border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Detailed Questions Audit (Attempt Result: {selectedAttempt.score}/{selectedAttempt.totalPossible} • {selectedAttempt.percentage}%)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Submitted on {new Date(selectedAttempt.submittedAt).toLocaleDateString()} at {new Date(selectedAttempt.submittedAt).toLocaleTimeString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-xl">
                        Time: {formatDuration(selectedAttempt.timeSpent)}
                      </span>
                    </div>
                  </div>

                  {/* QUESTIONS BREAKDOWN */}
                  <div className="space-y-4">
                    {(examData.questions || []).map((q: any, idx: number) => {
                      const studentAns = String(selectedAttempt.responses?.[q.id] || '').trim().toUpperCase();
                      const correctAns = String(q.correctAnswer || q.correctOption || '').trim().toUpperCase();
                      const isAnswered = Boolean(studentAns);
                      const isCorrect = isAnswered && studentAns === correctAns;

                      return (
                        <div 
                          key={q.id || idx}
                          className={`p-4 sm:p-5 rounded-2xl border transition-all space-y-3.5 ${
                            canReview
                              ? isCorrect
                                ? 'bg-emerald-50/40 border-emerald-200/90'
                                : 'bg-rose-50/40 border-rose-200/90'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-slate-700">
                                Question {idx + 1}
                              </span>
                              {q.topic && (
                                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                  {q.topic}
                                </span>
                              )}
                            </div>

                            {canReview ? (
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${
                                isCorrect 
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                                  : 'bg-rose-100 text-rose-800 border border-rose-300'
                              }`}>
                                {isCorrect ? <CheckCircle size={11} /> : <XCircle size={11} />}
                                {isCorrect ? 'Correct (+1)' : 'Incorrect (0)'}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 flex items-center gap-1">
                                <Lock size={10} /> Solution Hidden
                              </span>
                            )}
                          </div>

                          {/* QUESTION CONTENT */}
                          <div className="text-sm font-semibold text-slate-900 leading-relaxed">
                            <RichTextDisplay content={q.content} />
                          </div>

                          {/* OPTIONS GRID */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            {(['A', 'B', 'C', 'D'] as const).map(letter => {
                              const optText = q[`option${letter}`];
                              if (!optText) return null;

                              const isChosen = studentAns === letter;
                              const isTheRightAnswer = correctAns === letter;

                              let cardStyle = 'bg-white border-slate-200 text-slate-700';

                              if (canReview) {
                                if (isTheRightAnswer) {
                                  cardStyle = 'bg-emerald-100/90 border-emerald-400 text-emerald-950 font-bold shadow-xs';
                                } else if (isChosen && !isTheRightAnswer) {
                                  cardStyle = 'bg-rose-100/90 border-rose-300 text-rose-950 line-through';
                                }
                              } else {
                                if (isChosen) {
                                  cardStyle = 'bg-indigo-50 border-indigo-300 text-indigo-950 font-semibold';
                                }
                              }

                              return (
                                <div
                                  key={letter}
                                  className={`p-3 rounded-xl border flex items-start gap-2.5 transition-all ${cardStyle}`}
                                >
                                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 mt-0.5 ${
                                    canReview && isTheRightAnswer
                                      ? 'bg-emerald-600 text-white'
                                      : isChosen
                                      ? 'bg-indigo-600 text-white'
                                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                                  }`}>
                                    {letter}
                                  </span>

                                  <div className="flex-1 overflow-hidden">
                                    <RichTextDisplay content={optText} />
                                  </div>

                                  <div className="shrink-0 flex items-center gap-1">
                                    {isChosen && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-black">
                                        Your Pick
                                      </span>
                                    )}
                                    {canReview && isTheRightAnswer && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-200 text-emerald-900 font-black">
                                        Official Key
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* PEDAGOGICAL EXPLANATION */}
                          {canReview && q.explanation && (
                            <div className="p-3.5 bg-white/90 border border-slate-200 rounded-xl text-xs text-slate-700 space-y-1 shadow-xs">
                              <span className="font-bold text-indigo-700 flex items-center gap-1.5">
                                <HelpCircle size={13} /> Pedagogical Explanation & Rationale:
                              </span>
                              <div className="pt-0.5">
                                <RichTextDisplay content={q.explanation} />
                              </div>
                            </div>
                          )}

                          {!canReview && (
                            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 flex items-center gap-1.5">
                              <Lock size={12} className="text-amber-500 shrink-0" />
                              <span>Answer key and pedagogical explanation will be released when the teacher closes the exam.</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* FOOTER ACTIONS */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500">
            {attempts.length > 0 && (
              <span>Reviewing attempt <b>{selectedAttempt ? `#${attempts.length - attempts.findIndex(a => a.id === selectedAttempt.id)}` : ''}</b> of {attempts.length} total attempts</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {examData.allowRetakes && !examData.isClosed && onStartPractice && (
              <button
                onClick={() => {
                  onClose();
                  onStartPractice(examData, 'cbt');
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs flex items-center gap-1.5"
              >
                <Play size={13} />
                <span>Retake Exam</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
