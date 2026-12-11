/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Play, Award, Clock, CheckCircle2, XCircle, RotateCcw, 
  HelpCircle, ChevronRight, BookOpen, Users, AlertCircle, FileQuestion, 
  ArrowLeft, Eye, BarChart2, Trash2, ToggleLeft, ToggleRight, 
  Maximize2, GraduationCap, X, Check, ShieldCheck, Edit3, Printer
} from 'lucide-react';
import { MockExam, MockExamResult } from '../../types';
import RichTextDisplay from '../../components/common/RichTextDisplay';
import { useApp } from '../../store';
import { EditMockExamModal } from './components/EditMockExamModal';
import { MockExamSubmissionsModal } from './components/MockExamSubmissionsModal';
import { StudentMockExamAttemptsModal } from './components/StudentMockExamAttemptsModal';
import PrintableExamPaperModal from '../../components/PrintableExamPaperModal';

interface MockPracticeExamsProps {
  token: string | null;
  user: any;
  offeredSubjects: Array<{ 
    subjectId: string; 
    subjectName: string; 
    subjectCode?: string;
    classId?: string;
    className?: string;
  }>;
  studyGroups: any[];
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export default function MockPracticeExams({
  token,
  user,
  offeredSubjects,
  studyGroups,
  addToast
}: MockPracticeExamsProps) {
  const { startMockExamSession, schoolSettings, classes, subjects, arms } = useApp();
  const isTeacher = user?.role === 'TEACHER' || user?.role === 'ADMIN';

  const [mockExams, setMockExams] = useState<MockExam[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCreatingModalOpen, setIsCreatingModalOpen] = useState(false);

  // Generator form
  const [genSubjectId, setGenSubjectId] = useState('');
  const [genTopic, setGenTopic] = useState('');
  const [genDifficulty, setGenDifficulty] = useState('Medium');
  const [genCount, setGenCount] = useState(10);
  const [genDuration, setGenDuration] = useState(20);
  const [genTitle, setGenTitle] = useState('');
  const [genStudyGroupId, setGenStudyGroupId] = useState('');
  const [genAllowRetakes, setGenAllowRetakes] = useState(true);

  // Active in-tab exam taker state (casual practice)
  const [activeExam, setActiveExam] = useState<MockExam | null>(null);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Review state
  const [examResult, setExamResult] = useState<MockExamResult | null>(null);
  const [reviewQuestions, setReviewQuestions] = useState<any[]>([]);
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  // Teacher Modals & Permissions
  const [inspectExam, setInspectExam] = useState<MockExam | null>(null);
  const [resultsExam, setResultsExam] = useState<MockExam | null>(null);
  const [resultsData, setResultsData] = useState<{ exam: MockExam; results: MockExamResult[]; statistics: any } | null>(null);
  const [isLoadingResults, setIsLoadingResults] = useState(false);
  const [editingExam, setEditingExam] = useState<MockExam | null>(null);
  const [submissionsModalExamId, setSubmissionsModalExamId] = useState<string | null>(null);
  const [printableMockExam, setPrintableMockExam] = useState<MockExam | null>(null);

  // Student Attempt History & Detailed Review Modal State
  const [myAttempts, setMyAttempts] = useState<MockExamResult[]>([]);
  const [selectedExamForAttempts, setSelectedExamForAttempts] = useState<MockExam | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'attempted' | 'unattempted'>('all');

  const canUserEditExam = (exam: MockExam) => {
    if (!user || !exam) return false;
    if (user.role === 'ADMIN' || user.role === 'TEACHER') return true;
    if (exam.canEdit) return true;
    if (exam.creatorId === user.id) return true;
    if (exam.studyGroupId) {
      const grp = studyGroups.find(g => g.id === exam.studyGroupId);
      if (grp && (grp.groupLeaderId === user.id || grp.adminIds?.includes(user.id))) return true;
    }
    return false;
  };

  const fetchMyAttempts = async () => {
    if (!token || user?.role === 'TEACHER') return;
    try {
      const res = await fetch('/api/mock-exams/my-attempts', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMyAttempts(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load my attempts', err);
    }
  };

  const fetchMockExams = async () => {
    if (!token) return;
    try {
      setIsLoading(true);
      const res = await fetch('/api/mock-exams', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMockExams(data);
      }
    } catch (err) {
      console.error('Failed to load mock exams', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMockExams();
    fetchMyAttempts();
  }, [token]);

  // Exam timer countdown for in-tab casual practice
  useEffect(() => {
    if (!activeExam || timeRemaining <= 0) return;
    const interval = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmitMockExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeExam, timeRemaining]);

  const handleGenerateAndCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genSubjectId) {
      addToast('Please choose an offered subject', 'warning');
      return;
    }

    try {
      setIsGenerating(true);
      const subjectObj = offeredSubjects.find(s => s.subjectId === genSubjectId);
      const subjectName = subjectObj?.subjectName || 'Practice Subject';

      // 1. Generate questions using Gemini server-side AI endpoint
      const genRes = await fetch('/api/mock-exams/generate-questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          subjectId: genSubjectId,
          count: genCount,
          topic: genTopic,
          difficulty: genDifficulty
        })
      });

      if (!genRes.ok) {
        const err = await genRes.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to generate questions with AI');
      }

      const { questions } = await genRes.json();
      if (!questions || questions.length === 0) {
        throw new Error('No questions generated. Please try again.');
      }

      // 2. Persist Mock Exam to Supabase
      const title = genTitle.trim() || `${subjectName} ${genTopic ? `(${genTopic}) ` : ''}Practice Mock`;
      const chosenSubj = offeredSubjects.find(s => s.subjectId === genSubjectId);
      const targetClassId = chosenSubj?.classId || user?.classId;
      const saveRes = await fetch('/api/mock-exams', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          subjectId: genSubjectId,
          classId: targetClassId,
          duration: genDuration,
          questions,
          allowRetakes: genAllowRetakes,
          studyGroupId: genStudyGroupId || undefined
        })
      });

      if (!saveRes.ok) {
        const err = await saveRes.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save mock exam');
      }

      const newExam = await saveRes.json();
      addToast('AI Mock Practice Exam created successfully!', 'success');
      setMockExams(prev => [newExam, ...prev]);
      setIsCreatingModalOpen(false);

      // Reset form
      setGenTitle('');
      setGenTopic('');
      setGenStudyGroupId('');
      setGenAllowRetakes(true);
    } catch (err: any) {
      addToast(err.message || 'Error generating mock exam', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleStartInCBT = async (exam: MockExam) => {
    if (isTeacher) {
      addToast('Teachers and Administrators do not take exams. You can inspect questions or review student submissions.', 'info');
      return;
    }
    await startMockExamSession(exam.id);
  };

  const handleStartInTab = (exam: MockExam) => {
    if (isTeacher) {
      addToast('Teachers and Administrators do not take exams. You can inspect questions or review student submissions.', 'info');
      return;
    }
    setActiveExam(exam);
    setCurrentQIndex(0);
    setResponses({});
    setTimeRemaining(exam.duration * 60);
    setExamResult(null);
    setIsReviewOpen(false);
  };

  const handleSelectOption = (questionId: string, optionLetter: string) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: optionLetter
    }));
  };

  const handleSubmitMockExam = async (auto = false) => {
    if (!activeExam) return;
    if (!auto && !confirm('Are you sure you want to complete and submit this practice exam?')) {
      return;
    }

    try {
      setIsSubmitting(true);
      const timeSpent = (activeExam.duration * 60) - timeRemaining;

      const res = await fetch(`/api/mock-exams/${activeExam.id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          responses,
          timeSpent: Math.max(timeSpent, 0)
        })
      });

      if (!res.ok) {
        throw new Error('Failed to submit practice exam');
      }

      const data = await res.json();
      setExamResult(data.result);
      setReviewQuestions(data.reviewQuestions || []);
      setIsReviewOpen(true);
      setActiveExam(null);
      addToast(`Practice submitted! You scored ${data.result.score}/${data.result.totalPossible} (${data.result.percentage}%)`, 'success');
      fetchMyAttempts();
    } catch (err: any) {
      addToast(err.message || 'Error submitting practice exam', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Teacher actions: Toggle Allow Retakes
  const handleToggleRetakes = async (exam: MockExam) => {
    const nextVal = exam.allowRetakes === false; // toggle
    try {
      const res = await fetch(`/api/mock-exams/${exam.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ allowRetakes: nextVal })
      });
      if (res.ok) {
        setMockExams(prev => prev.map(m => m.id === exam.id ? { ...m, allowRetakes: nextVal } : m));
        addToast(`Exam set to: ${nextVal ? 'Multiple retakes allowed' : 'Single attempt only'}`, 'success');
      } else {
        addToast('Failed to update retake policy', 'error');
      }
    } catch {
      addToast('Error communicating with server', 'error');
    }
  };

  // Teacher actions: Toggle Close Status (releasing solutions)
  const handleToggleClosed = async (exam: MockExam) => {
    const nextVal = !exam.isClosed;
    try {
      const res = await fetch(`/api/mock-exams/${exam.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isClosed: nextVal })
      });
      if (res.ok) {
        setMockExams(prev => prev.map(m => m.id === exam.id ? { ...m, isClosed: nextVal } : m));
        addToast(nextVal ? 'Mock exam closed. Answer keys and rationales unlocked for all students.' : 'Mock exam reopened.', 'success');
      } else {
        addToast('Failed to update exam status', 'error');
      }
    } catch {
      addToast('Error communicating with server', 'error');
    }
  };

  // Teacher action: Delete Mock Exam
  const handleDeleteMockExam = async (examId: string) => {
    if (!confirm('Are you sure you want to permanently delete this mock exam and its student submissions?')) return;
    try {
      const res = await fetch(`/api/mock-exams/${examId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setMockExams(prev => prev.filter(m => m.id !== examId));
        addToast('Mock practice exam deleted', 'success');
      } else {
        addToast('Failed to delete mock exam', 'error');
      }
    } catch {
      addToast('Network error deleting mock exam', 'error');
    }
  };

  // Fetch results for teacher
  const handleViewResults = async (exam: MockExam) => {
    setResultsExam(exam);
    setIsLoadingResults(true);
    setResultsData(null);
    try {
      const res = await fetch(`/api/mock-exams/${exam.id}/results`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setResultsData(data);
      } else {
        addToast('Could not load student results', 'error');
      }
    } catch {
      addToast('Failed to fetch results', 'error');
    } finally {
      setIsLoadingResults(false);
    }
  };

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // ACTIVE EXAM TEST TAKER SCREEN (CASUAL IN-TAB MODE)
  if (activeExam) {
    const q = activeExam.questions[currentQIndex];
    const answeredCount = Object.keys(responses).length;
    const totalCount = activeExam.questions.length;

    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
        {/* Top Header Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
              Mock CBT Practice Exam
            </span>
            <h2 className="text-base font-bold text-slate-900 mt-1">{activeExam.title}</h2>
            <p className="text-xs text-slate-500 font-medium">
              Subject: <span className="text-slate-800 font-bold">{activeExam.subjectName}</span> • Progress: {answeredCount} of {totalCount} answered
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => handleStartInCBT(activeExam)}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
              title="Switch to full-screen exam engine"
            >
              <Maximize2 size={13} />
              Switch to Full CBT Engine
            </button>
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border font-mono font-bold text-sm shadow-xs ${
              timeRemaining < 180 
                ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse' 
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}>
              <Clock size={16} />
              {formatTimer(timeRemaining)}
            </div>

            <button
              onClick={() => handleSubmitMockExam(false)}
              disabled={isSubmitting}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer transition-all flex items-center gap-1.5"
            >
              <CheckCircle2 size={15} />
              Finish & Grade
            </button>
          </div>
        </div>

        {/* Question Area */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-black text-slate-500 uppercase tracking-wider">
              Question {currentQIndex + 1} of {totalCount}
            </span>
            {q.topic && (
              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                Topic: {q.topic}
              </span>
            )}
          </div>

          <div className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
            <RichTextDisplay content={q.content} />
          </div>

          {/* Options List */}
          <div className="space-y-3 pt-2">
            {(['A', 'B', 'C', 'D'] as const).map(letter => {
              const optText = q[`option${letter}`];
              if (!optText) return null;
              const isSelected = responses[q.id] === letter;

              return (
                <button
                  key={letter}
                  type="button"
                  onClick={() => handleSelectOption(q.id, letter)}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-start gap-3 cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-semibold shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 text-slate-800'
                  }`}
                >
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 mt-0.5 ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}>
                    {letter}
                  </span>
                  <div className="text-xs sm:text-sm flex-1">
                    <RichTextDisplay content={optText} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom Navigation */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-5">
            <button
              onClick={() => setCurrentQIndex(prev => Math.max(0, prev - 1))}
              disabled={currentQIndex === 0}
              className="px-4 py-2 border border-slate-200 hover:bg-slate-50 disabled:opacity-30 rounded-xl text-xs font-bold text-slate-700 cursor-pointer transition-all"
            >
              Previous
            </button>

            {/* Quick Grid Navigator */}
            <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto max-w-sm px-2">
              {activeExam.questions.map((item, idx) => {
                const isAns = Boolean(responses[item.id]);
                const isCurr = idx === currentQIndex;
                return (
                  <button
                    key={item.id}
                    onClick={() => setCurrentQIndex(idx)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${
                      isCurr
                        ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                        : isAns
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {currentQIndex < totalCount - 1 ? (
              <button
                onClick={() => setCurrentQIndex(prev => Math.min(totalCount - 1, prev + 1))}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all"
              >
                Next Question
              </button>
            ) : (
              <button
                onClick={() => handleSubmitMockExam(false)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all"
              >
                Submit Exam
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // REVIEW RESULTS SCREEN
  if (isReviewOpen && examResult) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
        <button
          onClick={() => {
            setIsReviewOpen(false);
            setExamResult(null);
            fetchMockExams();
            fetchMyAttempts();
          }}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft size={16} /> Return to Practice Mock Exams
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b pb-6">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                Performance Evaluation
              </span>
              <h2 className="text-xl font-bold text-slate-900 mt-1">{examResult.mockExamTitle}</h2>
              <p className="text-xs text-slate-500 font-medium">
                Subject: {examResult.subjectName} • Completed on {new Date(examResult.submittedAt).toLocaleDateString()}
              </p>
            </div>

            <div className="flex items-center gap-4 text-center">
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-2xl min-w-24">
                <p className="text-[10px] text-blue-600 font-bold uppercase">Score</p>
                <p className="text-2xl font-black text-blue-900">{examResult.score}/{examResult.totalPossible}</p>
              </div>
              <div className={`p-3 rounded-2xl min-w-24 border ${
                examResult.percentage >= 50
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-100'
                  : 'bg-rose-50 text-rose-900 border-rose-100'
              }`}>
                <p className="text-[10px] font-bold uppercase">Accuracy</p>
                <p className="text-2xl font-black">{examResult.percentage}%</p>
              </div>
            </div>
          </div>

          <h3 className="font-bold text-sm text-slate-900">Detailed Answer Review & Explanations</h3>

          <div className="space-y-4">
            {reviewQuestions.map((q, idx) => {
              const isCorrect = q.isCorrect;
              const studentAns = q.studentAnswer;

              return (
                <div 
                  key={q.id || idx}
                  className={`p-5 rounded-2xl border space-y-3 ${
                    isCorrect 
                      ? 'bg-emerald-50/40 border-emerald-200' 
                      : 'bg-rose-50/40 border-rose-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-bold text-slate-700">
                      Question {idx + 1}:
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                      isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {isCorrect ? 'Correct (+1)' : 'Incorrect (0)'}
                    </span>
                  </div>

                  <div className="text-sm font-semibold text-slate-900">
                    <RichTextDisplay content={q.content} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {(['A', 'B', 'C', 'D'] as const).map(letter => {
                      const isChosen = studentAns === letter;
                      const isTheRightAnswer = (q.correctAnswer || q.correctOption) === letter;

                      let style = 'bg-white border-slate-200 text-slate-600';
                      if (isTheRightAnswer) style = 'bg-emerald-100 border-emerald-300 text-emerald-900 font-bold';
                      else if (isChosen && !isTheRightAnswer) style = 'bg-rose-100 border-rose-300 text-rose-900 line-through';

                      return (
                        <div key={letter} className={`p-2.5 rounded-xl border flex items-start gap-2 ${style}`}>
                          <span className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold bg-white/80 shrink-0 mt-0.5">
                            {letter}
                          </span>
                          <div className="flex-1 overflow-hidden">
                            <RichTextDisplay content={q[`option${letter}`] || ''} />
                          </div>
                          {isTheRightAnswer && <span className="ml-auto text-[10px] text-emerald-700 font-bold shrink-0">Key</span>}
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <div className="p-3 bg-white/80 border border-slate-200 rounded-xl text-xs text-slate-700 space-y-1">
                      <span className="font-bold text-blue-700 flex items-center gap-1">
                        <HelpCircle size={13} /> Pedagogical Explanation:
                      </span>
                      <RichTextDisplay content={q.explanation} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className={`rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-lg ${
        isTeacher 
          ? 'bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900' 
          : 'bg-linear-to-r from-[#1D4ED8] via-[#2563EB] to-[#3B82F6]'
      }`}>
        <div className="relative z-10 max-w-2xl space-y-3">
          <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full backdrop-blur-xs flex items-center gap-1.5 w-max">
            {isTeacher ? <GraduationCap size={12} /> : <Sparkles size={12} />}
            {isTeacher ? 'Curriculum Mock Practice Exams Manager' : 'Automated CBT Practice Engine'}
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {isTeacher 
              ? 'Oversee Curriculum Objective Mock Practice Exams' 
              : 'Generate Curriculum Objective Mock Exams Instantly'}
          </h1>
          <p className="text-xs text-blue-100 leading-relaxed">
            {isTeacher
              ? 'Generate AI-crafted practice exams for your assigned classes, inspect syllabus coverage, configure retake policies, and monitor candidate participation and academic scores.'
              : 'Practice for official school examinations anytime! Generate tailored multiple-choice CBT questions for any subject offered to your class, invite your classmates or study group to practice together, and receive instant explanations.'}
          </p>

          <button
            onClick={() => setIsCreatingModalOpen(true)}
            className="mt-2 px-5 py-2.5 bg-white hover:bg-blue-50 text-blue-700 rounded-xl text-xs font-black shadow-md cursor-pointer transition-all flex items-center gap-2"
          >
            <Sparkles size={15} className="text-amber-500" />
            {isTeacher ? 'Create Class Practice Mock Exam' : 'Generate New Mock Practice Exam'}
          </button>
        </div>
      </div>

      {/* Mock Exams Available */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isTeacher ? 'Class Curriculum Mock Exams' : 'Available Practice Mock Exams'}
            </h2>
            <p className="text-xs text-slate-500">
              {isTeacher 
                ? 'Manage active mock exams, adjust retake settings, inspect questions, and review student grades'
                : 'Take practice exams, inspect scores, and review questions, answer keys, and pedagogical explanations'}
            </p>
          </div>
          <button
            onClick={() => {
              fetchMockExams();
              fetchMyAttempts();
            }}
            className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-600 text-xs font-bold cursor-pointer"
            title="Refresh list"
          >
            Refresh List
          </button>
        </div>

        {/* STUDENT FILTER TABS */}
        {!isTeacher && mockExams.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 pb-1">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              All Mock Exams ({mockExams.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('attempted')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                filterMode === 'attempted'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Award size={13} className={filterMode === 'attempted' ? 'text-amber-300' : 'text-amber-500'} />
              Attempted by Me ({mockExams.filter(e => myAttempts.some(a => a.mockExamId === e.id)).length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('unattempted')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterMode === 'unattempted'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Unattempted ({mockExams.filter(e => !myAttempts.some(a => a.mockExamId === e.id)).length})
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-400 font-medium bg-white rounded-2xl border border-slate-200">
            Loading practice examinations...
          </div>
        ) : mockExams.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <FileQuestion size={24} />
            </div>
            <h3 className="text-sm font-bold text-slate-800">No Mock Exams Generated Yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {isTeacher 
                ? 'No mock practice exams have been generated for your subjects yet. Click the button above to synthesize one tailored to your class curriculum.' 
                : "You haven't generated any practice mock exams for your offered subjects yet. Click the button above to generate one instantly!"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mockExams
              .filter(exam => {
                if (isTeacher || filterMode === 'all') return true;
                const hasAttempt = myAttempts.some(a => a.mockExamId === exam.id);
                if (filterMode === 'attempted') return hasAttempt;
                if (filterMode === 'unattempted') return !hasAttempt;
                return true;
              })
              .map(exam => {
                const allowRetakes = exam.allowRetakes !== false;
                const isClosed = Boolean(exam.isClosed);
                const userAttempts = myAttempts.filter(a => a.mockExamId === exam.id);
                const bestScore = userAttempts.length > 0 
                  ? Math.max(...userAttempts.map(a => Number(a.percentage) || 0)) 
                  : 0;

                return (
                  <div 
                    key={exam.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-black uppercase text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                            {exam.subjectName}
                          </span>
                          {isClosed ? (
                            <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                              Closed (Solutions Released)
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              Active
                            </span>
                          )}
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            allowRetakes 
                              ? 'text-indigo-700 bg-indigo-50 border-indigo-200' 
                              : 'text-amber-700 bg-amber-50 border-amber-200'
                          }`}>
                            {allowRetakes ? 'Multiple Retakes' : 'Single Attempt'}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1 shrink-0">
                          <Clock size={12} /> {exam.duration} mins
                        </span>
                      </div>

                      <h3 
                        onClick={() => !isTeacher && setSelectedExamForAttempts(exam)}
                        className={`font-bold text-sm text-slate-900 leading-snug ${!isTeacher ? 'cursor-pointer hover:text-indigo-600 transition-colors' : ''}`}
                      >
                        {exam.title}
                      </h3>

                      <div className="text-[11px] text-slate-500 space-y-1">
                        <p>Questions: <b className="text-slate-800">{exam.questions?.length || 0} Objective items</b></p>
                        <p>Author: <span className="text-slate-700 font-semibold">{exam.creatorName}</span> ({exam.creatorRole})</p>
                        {exam.studyGroupName && (
                          <p className="text-indigo-600 font-bold flex items-center gap-1">
                            <Users size={12} /> Study Group: {exam.studyGroupName}
                          </p>
                        )}
                      </div>

                      {/* STUDENT ATTEMPTS SUMMARY BADGE */}
                      {!isTeacher && (
                        <div className="pt-1">
                          {userAttempts.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => setSelectedExamForAttempts(exam)}
                              className="w-full flex items-center justify-between p-2.5 bg-indigo-50/80 hover:bg-indigo-100/90 border border-indigo-200/90 rounded-xl cursor-pointer text-left transition-all group"
                              title="Click to view all past attempts and review question solutions"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                  <Award size={14} className="text-amber-300" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                                    <span>{userAttempts.length} {userAttempts.length === 1 ? 'Attempt Taken' : 'Attempts Taken'}</span>
                                    <span className="text-indigo-300">•</span>
                                    <span className="text-emerald-700 font-extrabold">Best: {bestScore}%</span>
                                  </div>
                                  <span className="text-[10px] text-indigo-600 font-semibold flex items-center gap-0.5 group-hover:underline">
                                    <span>Review all attempts & answer keys</span>
                                    <ChevronRight size={10} />
                                  </span>
                                </div>
                              </div>
                              <span className="text-[10px] font-extrabold px-2 py-0.5 bg-white text-indigo-700 rounded-lg border border-indigo-200 shadow-2xs shrink-0">
                                Review
                              </span>
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium py-0.5">
                              <Clock size={12} className="text-slate-300 shrink-0" />
                              <span>Not attempted yet</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* ACTION BAR */}
                    <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-400">
                        Created {new Date(exam.createdAt).toLocaleDateString()}
                      </span>

                      {isTeacher ? (
                        /* TEACHER MANAGEMENT ACTIONS */
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => setInspectExam(exam)}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1"
                            title="Inspect questions, options, and keys"
                          >
                            <Eye size={13} />
                            Preview Questions
                          </button>

                          <button
                            onClick={() => setEditingExam(exam)}
                            className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1 shadow-xs"
                            title="Edit exam questions, options, answer keys, and policies"
                          >
                            <Edit3 size={13} />
                            Edit Exam
                          </button>

                          <button
                            onClick={() => setSubmissionsModalExamId(exam.id)}
                            className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1"
                            title="View student submissions and performance analytics"
                          >
                            <BarChart2 size={13} />
                            Submissions
                          </button>

                          <button
                            onClick={() => setPrintableMockExam(exam)}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1"
                            title="Preview & Print compact Question Paper or Marking Scheme"
                          >
                            <Printer size={13} />
                            Print Paper
                          </button>

                          <button
                            onClick={() => handleToggleRetakes(exam)}
                            className="px-2 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-[11px] font-medium cursor-pointer transition-all flex items-center gap-1"
                            title="Toggle whether students can take this exam multiple times"
                          >
                            {allowRetakes ? <ToggleRight size={14} className="text-emerald-600" /> : <ToggleLeft size={14} className="text-slate-400" />}
                            Retakes
                          </button>

                          <button
                            onClick={() => handleToggleClosed(exam)}
                            className={`px-2 py-1.5 rounded-xl text-[11px] font-medium cursor-pointer transition-all flex items-center gap-1 border ${
                              isClosed 
                                ? 'bg-amber-50 text-amber-800 border-amber-200' 
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                            title="Toggle whether exam is closed (closed exams reveal answers to all students)"
                          >
                            {isClosed ? 'Reopen' : 'Close & Release'}
                          </button>

                          <button
                            onClick={() => handleDeleteMockExam(exam.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Delete mock exam"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ) : (
                        /* STUDENT ACTIONS (WITH EDIT PRIVILEGES IF GROUP LEADER OR MONITOR) */
                        <div className="flex flex-wrap items-center gap-2">
                          {canUserEditExam(exam) && (
                            <>
                              <button
                                onClick={() => setInspectExam(exam)}
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1"
                                title="Preview exam questions and rationales"
                              >
                                <Eye size={13} />
                                Preview
                              </button>

                              <button
                                onClick={() => setEditingExam(exam)}
                                className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1"
                                title="Edit exam questions and settings"
                              >
                                <Edit3 size={13} />
                                Edit Exam
                              </button>

                              <button
                                onClick={() => setSubmissionsModalExamId(exam.id)}
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1"
                                title="View cohort submissions and analytics"
                              >
                                <BarChart2 size={13} />
                                Results
                              </button>

                              <button
                                onClick={() => setPrintableMockExam(exam)}
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1"
                                title="Preview & Print compact Question Paper"
                              >
                                <Printer size={13} />
                                Print
                              </button>
                            </>
                          )}

                          {/* STUDENT MY ATTEMPTS & REVIEW BUTTON */}
                          <button
                            onClick={() => setSelectedExamForAttempts(exam)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5 ${
                              userAttempts.length > 0 
                                ? 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 shadow-2xs' 
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                            }`}
                            title="View your attempts and review questions and answers"
                          >
                            <Award size={13} className={userAttempts.length > 0 ? "text-amber-500" : "text-slate-400"} />
                            <span>{userAttempts.length > 0 ? `Attempts (${userAttempts.length}) & Review` : 'Attempts & Review'}</span>
                          </button>

                          <button
                            onClick={() => handleStartInTab(exam)}
                            className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all"
                            title="Casual practice inside this tab"
                          >
                            Quick Practice
                          </button>

                          <button
                            onClick={() => handleStartInCBT(exam)}
                            className="px-3.5 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-all flex items-center gap-1.5"
                            title="Launch full CBT engine with proctoring and live answer backup"
                          >
                            <Play size={13} />
                            Official CBT Engine
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* TEACHER MODAL: INSPECT QUESTIONS */}
      {inspectExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden animate-scale-in">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center">
                  <Eye size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">{inspectExam.title}</h3>
                  <p className="text-[10px] text-slate-400">
                    Subject: {inspectExam.subjectName} • {inspectExam.questions.length} Items • {inspectExam.duration} mins
                  </p>
                </div>
              </div>
              <button onClick={() => setInspectExam(null)} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                <span className="text-slate-600">
                  Pedagogical preview with LaTeX equation rendering and answer keys.
                </span>
                <span className="font-bold text-blue-600">
                  Educator View
                </span>
              </div>

              <div className="space-y-4">
                {inspectExam.questions.map((q, idx) => (
                  <div key={q.id || idx} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-slate-700">Question {idx + 1}</span>
                      {q.difficulty && (
                        <span className="text-[10px] px-2 py-0.5 bg-slate-100 rounded text-slate-600 font-bold">
                          {q.difficulty}
                        </span>
                      )}
                    </div>

                    <div className="text-sm font-semibold text-slate-900">
                      <RichTextDisplay content={q.content} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {(['A', 'B', 'C', 'D'] as const).map(letter => {
                        const isCorrect = q.correctAnswer === letter;
                        return (
                          <div 
                            key={letter}
                            className={`p-2.5 rounded-xl border flex items-start gap-2 ${
                              isCorrect 
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold' 
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                            }`}
                          >
                            <span className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] bg-black/10 shrink-0 mt-0.5">
                              {letter}
                            </span>
                            <div className="flex-1 overflow-hidden">
                              <RichTextDisplay content={q[`option${letter}`] || ''} />
                            </div>
                            {isCorrect && <span className="ml-auto text-[10px] text-emerald-700 font-black shrink-0">Correct Key</span>}
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl text-xs text-blue-950 space-y-1">
                        <strong className="text-blue-900 block font-bold">Pedagogical Explanation:</strong>
                        <RichTextDisplay content={q.explanation} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setEditingExam(inspectExam);
                    setInspectExam(null);
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Edit3 size={13} />
                  Edit This Exam
                </button>
                <button
                  onClick={() => {
                    setPrintableMockExam(inspectExam);
                    setInspectExam(null);
                  }}
                  className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer size={13} />
                  Print Paper
                </button>
              </div>

              <button
                onClick={() => setInspectExam(null)}
                className="px-5 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MOCK EXAM MODAL */}
      {editingExam && (
        <EditMockExamModal
          isOpen={Boolean(editingExam)}
          onClose={() => setEditingExam(null)}
          exam={editingExam}
          token={token}
          onExamUpdated={(updated) => {
            setMockExams(prev => prev.map(m => m.id === updated.id ? updated : m));
          }}
          addToast={addToast}
        />
      )}

      {/* SUBMISSIONS & PERFORMANCE ANALYTICS MODAL */}
      {submissionsModalExamId && (
        <MockExamSubmissionsModal
          isOpen={Boolean(submissionsModalExamId)}
          onClose={() => setSubmissionsModalExamId(null)}
          mockExamId={submissionsModalExamId}
          token={token}
          user={user}
          onOpenEdit={(ex) => setEditingExam(ex)}
          addToast={addToast}
        />
      )}

      {/* STUDENT ATTEMPTS & REVIEW MODAL */}
      {selectedExamForAttempts && (
        <StudentMockExamAttemptsModal
          isOpen={Boolean(selectedExamForAttempts)}
          onClose={() => {
            setSelectedExamForAttempts(null);
            fetchMyAttempts();
          }}
          mockExam={selectedExamForAttempts}
          token={token}
          user={user}
          onStartPractice={(exam, mode) => {
            if (mode === 'cbt') {
              handleStartInCBT(exam);
            } else {
              handleStartInTab(exam);
            }
          }}
          addToast={addToast}
        />
      )}

      {/* GENERATE MODAL */}
      {isCreatingModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-100 animate-scale-in">
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Sparkles size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {isTeacher ? 'Create Class Practice Mock Exam' : 'Set AI Practice Mock Exam'}
                  </h3>
                  <p className="text-[10px] text-slate-400">Restricted to subjects offered by your class</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreatingModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGenerateAndCreate} className="space-y-4">
              {/* Subject Selection (Restricted to Subjects Offered) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Select Offered Subject <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={genSubjectId}
                  onChange={(e) => setGenSubjectId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-[#2563EB]"
                >
                  <option value="">Choose a subject...</option>
                  {offeredSubjects.map(s => (
                    <option key={`${s.classId || ''}-${s.subjectId}`} value={s.subjectId}>
                      {s.subjectName} {s.subjectCode ? `(${s.subjectCode})` : ''} {s.className ? `— [Class: ${s.className}]` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Topic Focus */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Topic / Syllabus Area (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Quadratic Equations, Photosynthesis, Organic Chemistry"
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                />
              </div>

              {/* Difficulty & Question Count */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Difficulty</label>
                  <select
                    value={genDifficulty}
                    onChange={(e) => setGenDifficulty(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-[#2563EB]"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard / Challenging</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Questions Count</label>
                  <select
                    value={genCount}
                    onChange={(e) => setGenCount(Number(e.target.value))}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-[#2563EB]"
                  >
                    <option value={5}>5 Questions</option>
                    <option value={10}>10 Questions</option>
                    <option value={15}>15 Questions</option>
                    <option value={20}>20 Questions</option>
                    <option value={30}>30 Questions</option>
                  </select>
                </div>
              </div>

              {/* Duration & Policy */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Time Duration (Mins)</label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={genDuration}
                    onChange={(e) => setGenDuration(Number(e.target.value))}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Retake Policy</label>
                  <select
                    value={genAllowRetakes ? 'yes' : 'no'}
                    onChange={(e) => setGenAllowRetakes(e.target.value === 'yes')}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-[#2563EB]"
                  >
                    <option value="yes">Allow Multiple Retakes</option>
                    <option value="no">Single Attempt Only</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-[11px] text-blue-900 space-y-1">
                <p className="font-bold flex items-center gap-1">
                  <AlertCircle size={13} /> Practice Policy
                </p>
                <p className="text-blue-800/90 leading-normal">
                  {isTeacher 
                    ? 'This exam will be published for your class. When retakes are allowed, students can practice repeatedly and immediately review answer rationales. If single attempt is chosen, solutions remain hidden until you mark the exam closed.'
                    : 'Mock exams generated here are tailored to your class curriculum. You can take them anytime in casual mode or launch the official proctored CBT engine.'}
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all flex items-center gap-2"
                >
                  <Sparkles size={14} />
                  {isGenerating ? 'Synthesizing Questions with AI...' : 'Generate & Publish Mock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COMPACT PRINTABLE MOCK PAPER MODAL */}
      <PrintableExamPaperModal
        isOpen={Boolean(printableMockExam)}
        onClose={() => setPrintableMockExam(null)}
        mockExam={printableMockExam}
        token={token}
        schoolSettings={schoolSettings}
        classes={classes}
        subjects={subjects}
        arms={arms}
        addToast={addToast}
      />
    </div>
  );
}
