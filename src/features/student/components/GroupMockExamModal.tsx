/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Clock, CheckCircle2, XCircle, ChevronRight, BookOpen, 
  AlertCircle, FileQuestion, ArrowLeft, X, Trophy, Check, Maximize2, ShieldCheck
} from 'lucide-react';
import { StudyGroup, MockExam, MockExamResult } from '../../../types';
import RichTextDisplay from '../../../components/common/RichTextDisplay';
import { useApp } from '../../../store';

interface CreateGroupMockExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeGroup: StudyGroup;
  offeredSubjects: Array<{ 
    subjectId: string; 
    subjectName: string; 
    subjectCode?: string;
    classId?: string;
    className?: string;
  }>;
  token: string | null;
  onExamCreated: (exam: MockExam, announcementMsg?: any) => void;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export function CreateGroupMockExamModal({
  isOpen,
  onClose,
  activeGroup,
  offeredSubjects,
  token,
  onExamCreated,
  addToast
}: CreateGroupMockExamModalProps) {
  const [subjectId, setSubjectId] = useState(activeGroup.subjectId || '');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [questionCount, setQuestionCount] = useState(10);
  const [duration, setDuration] = useState(20);
  const [title, setTitle] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (activeGroup.subjectId) {
      setSubjectId(activeGroup.subjectId);
    } else if (offeredSubjects.length > 0 && !subjectId) {
      setSubjectId(offeredSubjects[0].subjectId);
    }
  }, [activeGroup, offeredSubjects]);

  if (!isOpen) return null;

  const handleGenerateAndAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) {
      addToast('Please select a subject for the mock exam', 'warning');
      return;
    }

    try {
      setIsGenerating(true);
      const subjectObj = offeredSubjects.find(s => s.subjectId === subjectId);
      const subjectName = subjectObj?.subjectName || activeGroup.subjectName || 'Class Mock';

      // 1. Generate questions with server-side Gemini AI
      const genRes = await fetch('/api/mock-exams/generate-questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          subjectId,
          count: questionCount,
          topic: topic.trim(),
          difficulty
        })
      });

      if (!genRes.ok) {
        const err = await genRes.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to synthesize questions with AI');
      }

      const { questions } = await genRes.json();
      if (!questions || questions.length === 0) {
        throw new Error('No questions generated. Please try again.');
      }

      // 2. Persist Mock Exam assigned to this active study group
      const examTitle = title.trim() || `${activeGroup.name} - ${subjectName} Practice Mock`;
      const targetClassId = subjectObj?.classId || activeGroup.classId;
      const saveRes = await fetch('/api/mock-exams', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: examTitle,
          subjectId,
          classId: targetClassId,
          duration,
          questions,
          studyGroupId: activeGroup.id
        })
      });

      if (!saveRes.ok) {
        const err = await saveRes.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to assign practice mock exam to group');
      }

      const newExam = await saveRes.json();
      addToast(`Practice Mock Exam "${examTitle}" created and assigned to #${activeGroup.name}!`, 'success');
      onExamCreated(newExam);
      onClose();
    } catch (err: any) {
      addToast(err.message || 'Error creating group mock exam', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-slate-100 animate-scale-in">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs">
              <FileQuestion size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Assign Group Practice Mock Exam</h3>
              <p className="text-[10px] text-slate-500 font-medium">
                Group: #{activeGroup.name} {activeGroup.className ? `• Class: ${activeGroup.className}` : ''}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleGenerateAndAssign} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Exam Title (Optional)</label>
            <input
              type="text"
              placeholder={`e.g. ${activeGroup.name} Mid-Term Revision Mock`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-indigo-600"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Target Subject & Class Assignment *</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-600"
            >
              {offeredSubjects.map(s => (
                <option key={`${s.classId || ''}-${s.subjectId}`} value={s.subjectId}>
                  {s.subjectName} {s.subjectCode ? `(${s.subjectCode})` : ''} {s.className ? `— [Class: ${s.className}]` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Topic / Syllabus Area (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Chemical Bonding, Algebra & Quadratics, Ecology"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-indigo-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Difficulty Level</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-600"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard / Advanced</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Question Count</label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-600"
              >
                <option value={5}>5 Questions</option>
                <option value={10}>10 Questions</option>
                <option value={15}>15 Questions</option>
                <option value={20}>20 Questions</option>
                <option value={30}>30 Questions</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Time Duration (Minutes)</label>
            <input
              type="number"
              min={5}
              max={120}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-600"
            />
          </div>

          <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-[11px] text-indigo-950 space-y-1">
            <p className="font-bold flex items-center gap-1">
              <AlertCircle size={13} /> Class Group Assignment
            </p>
            <p className="text-indigo-900/90 leading-normal">
              An interactive practice announcement card will immediately be posted to this group chat. All members can participate, and performance can be reviewed by the assigned subject teacher and group leaders.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all flex items-center gap-2"
            >
              <Sparkles size={14} />
              {isGenerating ? 'Synthesizing with AI & Assigning...' : 'Assign Mock to Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface GroupMockExamTakerModalProps {
  examId: string;
  isOpen: boolean;
  onClose: () => void;
  token: string | null;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export function GroupMockExamTakerModal({
  examId,
  isOpen,
  onClose,
  token,
  addToast
}: GroupMockExamTakerModalProps) {
  const { startMockExamSession } = useApp();
  const [exam, setExam] = useState<MockExam | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [examResult, setExamResult] = useState<MockExamResult | null>(null);
  const [reviewQuestions, setReviewQuestions] = useState<any[]>([]);
  const [isReviewMode, setIsReviewMode] = useState(false);

  useEffect(() => {
    if (!isOpen || !examId || !token) return;

    const fetchExam = async () => {
      try {
        setIsLoading(true);
        const res = await fetch(`/api/mock-exams/${examId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Failed to load mock exam');
        const data = await res.json();
        setExam(data);
        setTimeRemaining(data.duration * 60);
        setCurrentQIndex(0);
        setResponses({});
        setExamResult(null);
        setIsReviewMode(false);
      } catch (err: any) {
        addToast(err.message || 'Error loading exam', 'error');
        onClose();
      } finally {
        setIsLoading(false);
      }
    };

    fetchExam();
  }, [isOpen, examId, token]);

  // Countdown timer
  useEffect(() => {
    if (!exam || isReviewMode || timeRemaining <= 0) return;
    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [exam, isReviewMode, timeRemaining]);

  if (!isOpen) return null;

  const handleLaunchFullCBT = async () => {
    if (!exam) return;
    onClose();
    await startMockExamSession(exam.id);
  };

  const handleSubmitExam = async (auto = false) => {
    if (!exam || isSubmitting) return;

    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/mock-exams/${exam.id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ responses })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to submit practice exam');
      }

      const data = await res.json();
      setExamResult(data.result);
      setReviewQuestions(data.reviewQuestions || []);
      setIsReviewMode(true);
      addToast(auto ? 'Time elapsed! Exam auto-submitted.' : 'Practice Exam Submitted!', 'success');
    } catch (err: any) {
      addToast(err.message || 'Error submitting exam', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const currentQ = exam?.questions[currentQIndex];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden animate-scale-in my-auto">
        {/* Top Header */}
        <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white">
              <Trophy size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white truncate max-w-sm">{exam?.title || 'Practice Mock Exam'}</h3>
              <p className="text-[10px] text-slate-400">Subject: {exam?.subjectName || 'Study Group Mock'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!isReviewMode && exam && (
              <>
                <button
                  type="button"
                  onClick={handleLaunchFullCBT}
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                  title="Switch to full-screen exam engine"
                >
                  <Maximize2 size={13} />
                  Full CBT Engine
                </button>
                <div className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-1.5 ${
                  timeRemaining < 120 
                    ? 'bg-rose-950 text-rose-300 border-rose-800 animate-pulse' 
                    : 'bg-slate-800 text-amber-400 border-slate-700'
                }`}>
                  <Clock size={13} />
                  <span>{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}</span>
                </div>
              </>
            )}
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {isLoading ? (
            <div className="p-16 text-center text-xs text-slate-400">Loading exam questions...</div>
          ) : isReviewMode && examResult ? (
            /* Performance & Answer Review View */
            <div className="space-y-6">
              <div className="p-5 bg-indigo-50 border border-indigo-100 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-md">
                    Session Result
                  </span>
                  <h4 className="text-lg font-black text-indigo-950 mt-1">{examResult.mockExamTitle}</h4>
                  <p className="text-xs text-indigo-800">
                    Accuracy: <strong>{examResult.percentage}%</strong> ({examResult.score}/{examResult.totalPossible} correct)
                  </p>
                </div>
                <div className="flex items-center gap-3 text-center">
                  <div className="p-3 bg-white rounded-xl border border-indigo-200 min-w-20">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Score</p>
                    <p className="text-xl font-black text-indigo-600">{examResult.score}/{examResult.totalPossible}</p>
                  </div>
                  <div className={`p-3 rounded-xl min-w-20 border ${
                    examResult.percentage >= 50 ? 'bg-emerald-100 text-emerald-900 border-emerald-300' : 'bg-rose-100 text-rose-900 border-rose-300'
                  }`}>
                    <p className="text-[10px] uppercase font-bold">Grade</p>
                    <p className="text-xl font-black">{examResult.percentage}%</p>
                  </div>
                </div>
              </div>

              <h5 className="font-bold text-xs uppercase tracking-wider text-slate-500">Explanations & Rationales</h5>

              <div className="space-y-4">
                {reviewQuestions.map((q, idx) => (
                  <div 
                    key={q.id || idx}
                    className={`p-4 rounded-2xl border text-xs space-y-2 ${
                      q.isCorrect ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800">Question {idx + 1}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        q.isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {q.isCorrect ? '✓ Correct' : '✕ Incorrect'}
                      </span>
                    </div>

                    <div className="font-medium text-slate-900">
                      <RichTextDisplay content={q.content} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                      {(['A', 'B', 'C', 'D'] as const).map(letter => {
                        const isChosen = q.studentAnswer === letter;
                        const isCorrectOpt = q.correctOption === letter;

                        return (
                          <div 
                            key={letter}
                            className={`p-2.5 rounded-xl border flex items-start gap-2 ${
                              isCorrectOpt 
                                ? 'bg-emerald-100 border-emerald-400 font-bold text-emerald-950' 
                                : isChosen 
                                ? 'bg-rose-100 border-rose-400 text-rose-950 font-bold'
                                : 'bg-white border-slate-200 text-slate-600'
                            }`}
                          >
                            <span className="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] bg-black/10 shrink-0 mt-0.5">
                              {letter}
                            </span>
                            <div className="flex-1 overflow-hidden">
                              <RichTextDisplay content={q[`option${letter}`] || ''} />
                            </div>
                            {isCorrectOpt && <span className="ml-auto text-[10px] text-emerald-700 font-bold shrink-0">Key</span>}
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div className="mt-2 p-2.5 bg-white/80 border border-slate-200 rounded-xl text-[11px] text-slate-700 space-y-1">
                        <strong className="text-slate-900 block font-bold">Explanation:</strong>
                        <RichTextDisplay content={q.explanation} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : currentQ ? (
            /* Active Question Form */
            <div className="space-y-6">
              {/* Question Navigation Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-100">
                {exam?.questions.map((q, idx) => {
                  const isAnswered = Boolean(responses[q.id]);
                  const isCurrent = idx === currentQIndex;
                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentQIndex(idx)}
                      className={`w-7 h-7 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer ${
                        isCurrent 
                          ? 'bg-indigo-600 text-white shadow-xs scale-105' 
                          : isAnswered 
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Question Prompt */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-bold text-indigo-600">Question {currentQIndex + 1} of {exam?.questions.length}</span>
                  <span>{Object.keys(responses).length} of {exam?.questions.length} answered</span>
                </div>
                <div className="text-base font-semibold text-slate-900 leading-relaxed">
                  <RichTextDisplay content={currentQ.content} />
                </div>
              </div>

              {/* Options */}
              <div className="space-y-2.5">
                {(['A', 'B', 'C', 'D'] as const).map(letter => {
                  const optText = currentQ[`option${letter}`];
                  if (!optText) return null;
                  const isSelected = responses[currentQ.id] === letter;

                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => setResponses(prev => ({ ...prev, [currentQ.id]: letter }))}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                        isSelected 
                          ? 'bg-indigo-50 border-indigo-600 text-indigo-950 font-bold shadow-xs' 
                          : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                        isSelected ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-300 text-slate-600'
                      }`}>
                        {letter}
                      </span>
                      <div className="text-xs flex-1">
                        <RichTextDisplay content={optText} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          {isReviewMode ? (
            <button
              onClick={onClose}
              className="ml-auto px-5 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              Close Review
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={currentQIndex === 0}
                onClick={() => setCurrentQIndex(prev => Math.max(0, prev - 1))}
                className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
              >
                Previous
              </button>

              <div className="flex items-center gap-2">
                {currentQIndex < (exam?.questions.length || 1) - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentQIndex(prev => prev + 1)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1"
                  >
                    Next <ChevronRight size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleSubmitExam(false)}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md flex items-center gap-1.5"
                  >
                    <Check size={14} />
                    {isSubmitting ? 'Submitting...' : 'Finish & Grade Exam'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
