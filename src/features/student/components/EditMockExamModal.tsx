import React, { useState } from 'react';
import { 
  X, Save, Plus, Trash2, Edit3, Clock, CheckCircle2, 
  AlertCircle, HelpCircle, FileText, ToggleLeft, ToggleRight,
  ChevronDown, ChevronUp, Sparkles, BookOpen
} from 'lucide-react';
import { MockExam, MockExamQuestion } from '../../../types';

interface EditMockExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  exam: MockExam;
  token: string | null;
  onExamUpdated: (updatedExam: MockExam) => void;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export const EditMockExamModal: React.FC<EditMockExamModalProps> = ({
  isOpen,
  onClose,
  exam,
  token,
  onExamUpdated,
  addToast
}) => {
  if (!isOpen || !exam) return null;

  const [title, setTitle] = useState(exam.title || '');
  const [duration, setDuration] = useState<number>(exam.duration || 30);
  const [allowRetakes, setAllowRetakes] = useState<boolean>(exam.allowRetakes !== false);
  const [isClosed, setIsClosed] = useState<boolean>(Boolean(exam.isClosed));
  const [questions, setQuestions] = useState<MockExamQuestion[]>(
    (exam.questions || []).map((q, idx) => ({
      ...q,
      id: q.id || `q-${Date.now()}-${idx}`,
      marks: q.marks || 1,
      correctAnswer: q.correctAnswer || 'A'
    }))
  );
  const [activeQuestionIndex, setActiveQuestionIndex] = useState<number>(0);
  const [isSaving, setIsSaving] = useState(false);

  const handleAddQuestion = () => {
    const newQ: MockExamQuestion = {
      id: `q-${Date.now()}-${questions.length + 1}`,
      content: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctAnswer: 'A',
      explanation: '',
      marks: 1,
      difficulty: 'Medium',
      topic: 'General'
    };
    setQuestions([...questions, newQ]);
    setActiveQuestionIndex(questions.length);
  };

  const handleRemoveQuestion = (indexToRemove: number) => {
    if (questions.length <= 1) {
      addToast('A mock exam must contain at least 1 question.', 'warning');
      return;
    }
    const updated = questions.filter((_, idx) => idx !== indexToRemove);
    setQuestions(updated);
    if (activeQuestionIndex >= updated.length) {
      setActiveQuestionIndex(Math.max(0, updated.length - 1));
    }
  };

  const updateActiveQuestion = (field: keyof MockExamQuestion, value: any) => {
    setQuestions(prev => {
      const copy = [...prev];
      if (copy[activeQuestionIndex]) {
        copy[activeQuestionIndex] = {
          ...copy[activeQuestionIndex],
          [field]: value
        };
      }
      return copy;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      addToast('Please enter an exam title.', 'warning');
      return;
    }

    if (questions.length === 0) {
      addToast('Please add at least one question.', 'warning');
      return;
    }

    // Validate that questions have content and options
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.content.trim()) {
        addToast(`Question ${i + 1} is missing its question prompt text.`, 'warning');
        setActiveQuestionIndex(i);
        return;
      }
      if (!q.optionA.trim() || !q.optionB.trim() || !q.optionC.trim() || !q.optionD.trim()) {
        addToast(`Question ${i + 1} must have all 4 options (A, B, C, D) filled.`, 'warning');
        setActiveQuestionIndex(i);
        return;
      }
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/mock-exams/${exam.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: title.trim(),
          duration: Number(duration) || 30,
          allowRetakes,
          isClosed,
          questions
        })
      });

      if (res.ok) {
        const data = await res.json();
        const updatedExam = data.mock || {
          ...exam,
          title: title.trim(),
          duration: Number(duration) || 30,
          allowRetakes,
          isClosed,
          questions
        };
        addToast('Mock practice exam updated successfully in Supabase.', 'success');
        onExamUpdated(updatedExam);
        onClose();
      } else {
        const err = await res.json().catch(() => ({}));
        addToast(err.error || 'Failed to update mock exam.', 'error');
      }
    } catch {
      addToast('Network error while saving mock exam changes.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const activeQ = questions[activeQuestionIndex];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Edit3 size={18} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">Edit CBT Mock Practice Exam</h2>
              <p className="text-xs text-slate-500 font-medium">
                {exam.subjectName} • {exam.className || 'All Streams'} • Created by {exam.creatorName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            
            {/* General Settings */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/80">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-700">Exam Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Midterm Physics Mock Practice"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Clock size={12} className="text-slate-400" /> Duration (Mins)
                </label>
                <input
                  type="number"
                  min="5"
                  max="180"
                  required
                  value={duration}
                  onChange={(e) => setDuration(Math.max(5, parseInt(e.target.value) || 30))}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-indigo-600 text-slate-900"
                />
              </div>

              {/* Policy Toggles */}
              <div className="sm:col-span-3 flex flex-wrap items-center gap-6 pt-2 border-t border-slate-200/60">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allowRetakes}
                    onChange={(e) => setAllowRetakes(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Allow Unlimited Retakes</span>
                    <span className="text-[10px] text-slate-500 block">Students can practice multiple times for revision</span>
                  </div>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isClosed}
                    onChange={(e) => setIsClosed(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Mark as Closed / Completed</span>
                    <span className="text-[10px] text-slate-500 block">Releases official answers and detailed explanations to all students</span>
                  </div>
                </label>
              </div>
            </div>

            {/* Questions Management */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <BookOpen size={14} className="text-indigo-600" />
                    Questions Management ({questions.length})
                  </h3>
                  <p className="text-[11px] text-slate-400">Click a question tab to modify its prompt, options, answer key, and explanation.</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} /> Add Question
                </button>
              </div>

              {/* Question Navigation Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-100">
                {questions.map((q, idx) => {
                  const isActive = idx === activeQuestionIndex;
                  return (
                    <button
                      key={q.id || idx}
                      type="button"
                      onClick={() => setActiveQuestionIndex(idx)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <span>Q{idx + 1}</span>
                      {q.content.trim() ? (
                        <CheckCircle2 size={11} className={isActive ? 'text-indigo-200' : 'text-emerald-500'} />
                      ) : (
                        <AlertCircle size={11} className={isActive ? 'text-amber-200' : 'text-amber-500'} />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Active Question Editor */}
              {activeQ && (
                <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white font-black text-xs flex items-center justify-center">
                        {activeQuestionIndex + 1}
                      </span>
                      <span className="text-xs font-bold text-slate-800">Question {activeQuestionIndex + 1} Configuration</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={activeQ.difficulty || 'Medium'}
                        onChange={(e) => updateActiveQuestion('difficulty', e.target.value)}
                        className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 outline-none"
                      >
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>

                      <input
                        type="text"
                        placeholder="Topic (e.g. Waves)"
                        value={activeQ.topic || ''}
                        onChange={(e) => updateActiveQuestion('topic', e.target.value)}
                        className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 outline-none w-28"
                      />

                      <button
                        type="button"
                        onClick={() => handleRemoveQuestion(activeQuestionIndex)}
                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete Question"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Question Content */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <FileText size={12} className="text-indigo-600" /> Question Prompt *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={activeQ.content}
                      onChange={(e) => updateActiveQuestion('content', e.target.value)}
                      placeholder="Type the question content or problem statement here..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 leading-relaxed"
                    />
                  </div>

                  {/* 4 Options Grid */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">
                      Options & Correct Answer Key *
                    </label>
                    <p className="text-[11px] text-slate-400">Select the radio button next to the option that serves as the official correct answer key.</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      {(['A', 'B', 'C', 'D'] as const).map((optKey) => {
                        const isCorrect = activeQ.correctAnswer === optKey;
                        const fieldName = `option${optKey}` as keyof MockExamQuestion;
                        return (
                          <div
                            key={optKey}
                            className={`p-2.5 rounded-xl border transition-all flex items-start gap-2 ${
                              isCorrect
                                ? 'bg-emerald-50/70 border-emerald-300 ring-1 ring-emerald-400'
                                : 'bg-slate-50 border-slate-200 focus-within:bg-white focus-within:border-slate-300'
                            }`}
                          >
                            <label className="flex items-center gap-1.5 cursor-pointer mt-1">
                              <input
                                type="radio"
                                name={`correctAnswer-${activeQ.id}`}
                                checked={isCorrect}
                                onChange={() => updateActiveQuestion('correctAnswer', optKey)}
                                className="w-4 h-4 text-emerald-600 border-slate-300 focus:ring-emerald-500 cursor-pointer"
                              />
                              <span className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-black ${
                                isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                              }`}>
                                {optKey}
                              </span>
                            </label>
                            <input
                              type="text"
                              required
                              value={(activeQ[fieldName] as string) || ''}
                              onChange={(e) => updateActiveQuestion(fieldName, e.target.value)}
                              placeholder={`Option ${optKey} text`}
                              className="w-full bg-transparent text-xs font-medium text-slate-900 outline-none border-0 p-0 focus:ring-0"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Explanation */}
                  <div className="space-y-1 pt-1">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <HelpCircle size={12} className="text-indigo-600" /> Pedagogical Explanation / Rationale
                    </label>
                    <textarea
                      rows={2}
                      value={activeQ.explanation || ''}
                      onChange={(e) => updateActiveQuestion('explanation', e.target.value)}
                      placeholder="Explain step-by-step why the answer key is correct (visible to candidates upon exam completion)..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-indigo-600"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-indigo-200 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Save size={14} />
              {isSaving ? 'Saving to Supabase...' : 'Save Exam Changes'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
