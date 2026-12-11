/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  BarChart2, FileText, CheckCircle2, AlertTriangle, ShieldCheck, 
  X, Plus, Trash2, Users, Lock, Eye, Send, HelpCircle, Check
} from 'lucide-react';
import { GroupMessage, PollData, QuestionnaireData, QuestionnaireQuestion } from '../../../types';

interface GroupMember {
  id: string;
  name: string;
  username: string;
  role: string;
  isGroupAdmin?: boolean;
  isMonitor?: boolean;
  isTeacher?: boolean;
}

interface CreatePollModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId: string;
  token: string | null;
  onPollCreated: (msg: GroupMessage) => void;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export function CreatePollModal({
  isOpen,
  onClose,
  groupId,
  token,
  onPollCreated,
  addToast
}: CreatePollModalProps) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [targetType, setTargetType] = useState<'ALL' | 'SPECIFIC'>('ALL');
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !groupId || !token) return;
    const fetchMembers = async () => {
      try {
        setIsLoadingMembers(true);
        const res = await fetch(`/api/study-groups/${groupId}/members`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setMembers(data);
        }
      } catch (err) {
        console.error('Failed to load group members', err);
      } finally {
        setIsLoadingMembers(false);
      }
    };
    fetchMembers();
  }, [isOpen, groupId, token]);

  if (!isOpen) return null;

  const handleAddOption = () => {
    if (options.length >= 6) {
      addToast('Maximum of 6 poll options permitted', 'warning');
      return;
    }
    setOptions(prev => [...prev, '']);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) {
      addToast('A poll requires at least 2 options', 'warning');
      return;
    }
    setOptions(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleOptionChange = (val: string, index: number) => {
    setOptions(prev => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  };

  const handleToggleMember = (mId: string) => {
    setSelectedMemberIds(prev => 
      prev.includes(mId) ? prev.filter(id => id !== mId) : [...prev, mId]
    );
  };

  const handleSubmitPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) {
      addToast('Please provide a poll question', 'warning');
      return;
    }

    const cleanOptions = options.map(o => o.trim()).filter(Boolean);
    if (cleanOptions.length < 2) {
      addToast('Please provide at least 2 valid poll options', 'warning');
      return;
    }

    if (targetType === 'SPECIFIC' && selectedMemberIds.length === 0) {
      addToast('Please select at least one member for targeted audience', 'warning');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/study-groups/${groupId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          type: 'POLL',
          content: question.trim(),
          pollData: {
            question: question.trim(),
            options: cleanOptions
          },
          targetedMemberIds: targetType === 'SPECIFIC' ? selectedMemberIds : undefined,
          isConfidentialTarget: targetType === 'SPECIFIC'
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to create poll');
      }

      const createdMsg = await res.json();
      addToast('Poll published to study group!', 'success');
      onPollCreated(createdMsg);
      onClose();
    } catch (err: any) {
      addToast(err.message || 'Error publishing poll', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-slate-100 my-auto animate-scale-in">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold">
              <BarChart2 size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Create Study Group Poll</h3>
              <p className="text-[10px] text-slate-400">Interactive voting and analysis</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmitPoll} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Poll Question *</label>
            <input
              required
              type="text"
              placeholder="e.g. Which topic should we review in our next session?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 block">Options (Min 2, Max 6)</label>
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  required
                  type="text"
                  placeholder={`Option ${idx + 1}`}
                  value={opt}
                  onChange={(e) => handleOptionChange(e.target.value, idx)}
                  className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-600"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(idx)}
                    className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}

            {options.length < 6 && (
              <button
                type="button"
                onClick={handleAddOption}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer pt-1"
              >
                <Plus size={14} /> Add Another Option
              </button>
            )}
          </div>

          {/* Target Audience Selector */}
          <div className="space-y-2 pt-1 border-t border-slate-100">
            <label className="text-xs font-bold text-slate-700 block">Audience & Confidentiality</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTargetType('ALL')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-center cursor-pointer transition-all ${
                  targetType === 'ALL' ? 'bg-blue-50 border-blue-600 text-blue-900' : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                All Group Members
              </button>
              <button
                type="button"
                onClick={() => setTargetType('SPECIFIC')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-center cursor-pointer transition-all ${
                  targetType === 'SPECIFIC' ? 'bg-amber-50 border-amber-600 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                Select Specific Members
              </button>
            </div>

            {targetType === 'SPECIFIC' && (
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2 text-xs">
                <div className="flex items-center gap-1.5 text-amber-900 font-bold">
                  <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                  <span>Confidential Sample Selected</span>
                </div>
                <p className="text-[11px] text-amber-800 leading-normal">
                  Only the selected members and group admins will see this poll. The rest will not see it. Selected members receive a confidential warning prompt not to discuss it in the group.
                </p>

                <div className="max-h-36 overflow-y-auto space-y-1 pt-1">
                  {members.map(m => (
                    <label key={m.id} className="flex items-center gap-2 p-1.5 hover:bg-amber-100/50 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedMemberIds.includes(m.id)}
                        onChange={() => handleToggleMember(m.id)}
                        className="rounded text-amber-600 focus:ring-amber-500"
                      />
                      <span className="font-semibold text-slate-800 text-xs truncate">{m.name}</span>
                      <span className="text-[10px] text-slate-400">(@{m.username})</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="p-2.5 bg-slate-50 rounded-xl text-[10px] text-slate-500 flex items-center gap-1.5">
            <Lock size={12} className="text-slate-400 shrink-0" />
            <span>Analysis and individual voter breakdowns are restricted to the creator and group admins.</span>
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
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all"
            >
              {isSubmitting ? 'Creating...' : 'Publish Poll'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CreateQuestionnaireModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId: string;
  token: string | null;
  onQuestionnaireCreated: (msg: GroupMessage) => void;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export function CreateQuestionnaireModal({
  isOpen,
  onClose,
  groupId,
  token,
  onQuestionnaireCreated,
  addToast
}: CreateQuestionnaireModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<Array<{ id: string; question: string; type: 'TEXT' | 'MULTIPLE_CHOICE'; options: string[] }>>([
    { id: 'q_1', question: '', type: 'TEXT', options: ['', ''] }
  ]);
  const [targetType, setTargetType] = useState<'ALL' | 'SPECIFIC'>('ALL');
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !groupId || !token) return;
    const fetchMembers = async () => {
      try {
        const res = await fetch(`/api/study-groups/${groupId}/members`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setMembers(data);
        }
      } catch (err) {
        console.error('Failed to load group members', err);
      }
    };
    fetchMembers();
  }, [isOpen, groupId, token]);

  if (!isOpen) return null;

  const handleAddQuestion = () => {
    setQuestions(prev => [
      ...prev,
      { id: `q_${Date.now()}`, question: '', type: 'TEXT', options: ['', ''] }
    ]);
  };

  const handleRemoveQuestion = (idx: number) => {
    if (questions.length <= 1) {
      addToast('A questionnaire must have at least 1 question', 'warning');
      return;
    }
    setQuestions(prev => prev.filter((_, i) => i !== idx));
  };

  const handleToggleMember = (mId: string) => {
    setSelectedMemberIds(prev => 
      prev.includes(mId) ? prev.filter(id => id !== mId) : [...prev, mId]
    );
  };

  const handleSubmitQuestionnaire = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      addToast('Please provide a questionnaire title', 'warning');
      return;
    }

    const cleanQuestions = questions.map(q => ({
      id: q.id,
      question: q.question.trim(),
      type: q.type,
      options: q.type === 'MULTIPLE_CHOICE' ? q.options.map(o => o.trim()).filter(Boolean) : undefined
    })).filter(q => q.question.length > 0);

    if (cleanQuestions.length === 0) {
      addToast('Please provide at least one valid question', 'warning');
      return;
    }

    if (targetType === 'SPECIFIC' && selectedMemberIds.length === 0) {
      addToast('Please select at least one recipient for targeted sample', 'warning');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/study-groups/${groupId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          type: 'QUESTIONNAIRE',
          content: title.trim(),
          questionnaireData: {
            title: title.trim(),
            description: description.trim(),
            questions: cleanQuestions
          },
          targetedMemberIds: targetType === 'SPECIFIC' ? selectedMemberIds : undefined,
          isConfidentialTarget: targetType === 'SPECIFIC'
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to create questionnaire');
      }

      const createdMsg = await res.json();
      addToast('Questionnaire published to study group!', 'success');
      onQuestionnaireCreated(createdMsg);
      onClose();
    } catch (err: any) {
      addToast(err.message || 'Error publishing questionnaire', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 my-auto animate-scale-in">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-bold">
              <FileText size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Create Study Questionnaire</h3>
              <p className="text-[10px] text-slate-400">Gather structured feedback or responses</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmitQuestionnaire} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Questionnaire Title *</label>
            <input
              required
              type="text"
              placeholder="e.g. Study Habits & Preferred Exam Prep Times"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-purple-600"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Instructions / Description (Optional)</label>
            <textarea
              rows={2}
              placeholder="Provide context or instructions for respondents..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-purple-600"
            />
          </div>

          {/* Questions Builder */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800">Questions ({questions.length})</label>
              <button
                type="button"
                onClick={handleAddQuestion}
                className="text-xs font-bold text-purple-600 hover:text-purple-700 flex items-center gap-1 cursor-pointer"
              >
                <Plus size={14} /> Add Question
              </button>
            </div>

            {questions.map((q, idx) => (
              <div key={q.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-700">Question #{idx + 1}</span>
                  <div className="flex items-center gap-2">
                    <select
                      value={q.type}
                      onChange={(e) => {
                        const newType = e.target.value as 'TEXT' | 'MULTIPLE_CHOICE';
                        setQuestions(prev => prev.map((item, i) => i === idx ? { ...item, type: newType } : item));
                      }}
                      className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold outline-none"
                    >
                      <option value="TEXT">Freeform Text</option>
                      <option value="MULTIPLE_CHOICE">Multiple Choice</option>
                    </select>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestion(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                <input
                  required
                  type="text"
                  placeholder="Enter the question prompt..."
                  value={q.question}
                  onChange={(e) => {
                    const text = e.target.value;
                    setQuestions(prev => prev.map((item, i) => i === idx ? { ...item, question: text } : item));
                  }}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-purple-600"
                />

                {q.type === 'MULTIPLE_CHOICE' && (
                  <div className="space-y-1.5 pl-2 pt-1 border-l-2 border-purple-300">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Answer Options:</p>
                    {q.options.map((opt, oIdx) => (
                      <input
                        key={oIdx}
                        type="text"
                        placeholder={`Option ${oIdx + 1}`}
                        value={opt}
                        onChange={(e) => {
                          const val = e.target.value;
                          setQuestions(prev => prev.map((item, i) => {
                            if (i !== idx) return item;
                            const nextOpts = [...item.options];
                            nextOpts[oIdx] = val;
                            return { ...item, options: nextOpts };
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] outline-none"
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Target Audience */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="text-xs font-bold text-slate-700 block">Target Audience</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTargetType('ALL')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-center cursor-pointer transition-all ${
                  targetType === 'ALL' ? 'bg-purple-50 border-purple-600 text-purple-900' : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                All Group Members
              </button>
              <button
                type="button"
                onClick={() => setTargetType('SPECIFIC')}
                className={`p-2.5 rounded-xl border text-xs font-bold text-center cursor-pointer transition-all ${
                  targetType === 'SPECIFIC' ? 'bg-amber-50 border-amber-600 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                Select Specific Members
              </button>
            </div>

            {targetType === 'SPECIFIC' && (
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2 text-xs">
                <div className="flex items-center gap-1.5 text-amber-900 font-bold">
                  <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                  <span>Confidential Sampling Protocol</span>
                </div>
                <p className="text-[11px] text-amber-800 leading-normal">
                  The questionnaire will only be visible to selected respondents. A confidential notice will instruct them to answer privately and not discuss it in the group.
                </p>

                <div className="max-h-36 overflow-y-auto space-y-1 pt-1">
                  {members.map(m => (
                    <label key={m.id} className="flex items-center gap-2 p-1.5 hover:bg-amber-100/50 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedMemberIds.includes(m.id)}
                        onChange={() => handleToggleMember(m.id)}
                        className="rounded text-amber-600 focus:ring-amber-500"
                      />
                      <span className="font-semibold text-slate-800 text-xs truncate">{m.name}</span>
                      <span className="text-[10px] text-slate-400">(@{m.username})</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </form>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleSubmitQuestionnaire}
            className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all"
          >
            {isSubmitting ? 'Creating...' : 'Publish Questionnaire'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface AnswerQuestionnaireModalProps {
  message: GroupMessage;
  isOpen: boolean;
  onClose: () => void;
  token: string | null;
  onAnswerSubmitted: (updatedMsg: GroupMessage) => void;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export function AnswerQuestionnaireModal({
  message,
  isOpen,
  onClose,
  token,
  onAnswerSubmitted,
  addToast
}: AnswerQuestionnaireModalProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !message.questionnaireData) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const formatted = Object.entries(answers).map(([qId, ans]) => ({
      questionId: qId,
      answer: ans.trim()
    }));

    if (formatted.length === 0) {
      addToast('Please answer at least one question', 'warning');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/study-groups/messages/${message.id}/questionnaire-response`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ answers: formatted })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to submit responses');
      }

      const data = await res.json();
      addToast('Responses submitted securely to creator & instructors!', 'success');
      onAnswerSubmitted(data.messageItem);
      onClose();
    } catch (err: any) {
      addToast(err.message || 'Error submitting responses', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 my-auto animate-scale-in">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold">
              <FileText size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{message.questionnaireData.title}</h3>
              <p className="text-[10px] text-slate-400">Created by {message.senderName}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        {/* Confidential Prompt Warning Banner */}
        {message.isConfidentialTarget && (
          <div className="p-3.5 bg-amber-50 border-b border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="font-bold block">Confidential Selection Notice:</strong>
              Please answer this questionnaire carefully. <strong>Do not discuss this questionnaire in the group chat</strong>, as you were specifically selected as a confidential respondent.
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {message.questionnaireData.description && (
            <p className="text-xs text-slate-600 italic bg-slate-50 p-3 rounded-xl border border-slate-200">
              {message.questionnaireData.description}
            </p>
          )}

          <div className="space-y-4">
            {message.questionnaireData.questions.map((q, idx) => (
              <div key={q.id || idx} className="space-y-2 p-3.5 bg-slate-50/70 border border-slate-200 rounded-2xl">
                <label className="text-xs font-bold text-slate-800 block">
                  {idx + 1}. {q.question}
                </label>

                {q.type === 'MULTIPLE_CHOICE' && q.options && q.options.length > 0 ? (
                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => (
                      <label 
                        key={oIdx} 
                        className={`flex items-center gap-2.5 p-2 rounded-xl border cursor-pointer transition-all text-xs ${
                          answers[q.id] === opt ? 'bg-purple-50 border-purple-500 font-bold text-purple-900' : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question_${q.id}`}
                          value={opt}
                          checked={answers[q.id] === opt}
                          onChange={() => setAnswers(prev => ({ ...prev, [q.id]: opt }))}
                          className="text-purple-600 focus:ring-purple-500"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <textarea
                    rows={3}
                    placeholder="Type your answer here..."
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:border-purple-600"
                  />
                )}
              </div>
            ))}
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
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all flex items-center gap-1.5"
            >
              <Send size={13} />
              {isSubmitting ? 'Submitting...' : 'Submit Answers'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface PollAnalyticsModalProps {
  message: GroupMessage;
  isOpen: boolean;
  onClose: () => void;
}

export function PollAnalyticsModal({
  message,
  isOpen,
  onClose
}: PollAnalyticsModalProps) {
  if (!isOpen || !message.pollData) return null;

  const totalVotes = message.pollData.options.reduce((acc, opt) => acc + (opt.voterIds?.length || 0), 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-slate-100 animate-scale-in">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
              <BarChart2 size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Poll Analysis & Voter Breakdown</h3>
              <p className="text-[10px] text-slate-400">Confidential admin & creator breakdown</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
          <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Question:</p>
          <h4 className="text-sm font-bold text-slate-900">{message.pollData.question}</h4>
          <p className="text-xs text-blue-600 font-semibold mt-1">Total Votes Cast: {totalVotes}</p>
        </div>

        <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
          {message.pollData.options.map((opt, idx) => {
            const count = opt.voterIds?.length || 0;
            const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;

            return (
              <div key={opt.id || idx} className="p-3 bg-white border border-slate-200 rounded-2xl space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">{opt.text}</span>
                  <span className="font-black text-blue-600">{count} votes ({pct}%)</span>
                </div>

                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>

                {opt.voters && opt.voters.length > 0 ? (
                  <div className="pt-1 text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">Voters: </span>
                    {opt.voters.map(v => v.name).join(', ')}
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-400 italic">No voters recorded for this option yet.</p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
}

interface QuestionnaireAnalyticsModalProps {
  message: GroupMessage;
  isOpen: boolean;
  onClose: () => void;
}

export function QuestionnaireAnalyticsModal({
  message,
  isOpen,
  onClose
}: QuestionnaireAnalyticsModalProps) {
  if (!isOpen || !message.questionnaireData) return null;

  const responses = message.questionnaireData.responses || [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl border border-slate-100 max-h-[90vh] flex flex-col animate-scale-in">
        <div className="flex items-center justify-between border-b pb-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center font-bold">
              <FileText size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Questionnaire Responses & Analysis</h3>
              <p className="text-[10px] text-slate-400">Restricted view: Creator & group admins only</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="p-3.5 bg-purple-50/60 rounded-2xl border border-purple-200 shrink-0">
          <h4 className="text-sm font-bold text-purple-950">{message.questionnaireData.title}</h4>
          <p className="text-xs text-purple-700 font-medium mt-0.5">
            Total Submissions: <strong>{responses.length}</strong>
          </p>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {responses.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400">
              No member responses submitted yet.
            </div>
          ) : (
            responses.map((resp, rIdx) => (
              <div key={resp.respondentId || rIdx} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 text-xs">
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="font-bold text-slate-900">{resp.respondentName}</span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(resp.submittedAt).toLocaleString()}
                  </span>
                </div>

                <div className="space-y-2">
                  {resp.answers.map((ans, aIdx) => {
                    const q = message.questionnaireData?.questions.find(item => item.id === ans.questionId);
                    return (
                      <div key={aIdx} className="space-y-0.5">
                        <p className="text-[11px] font-semibold text-slate-500">{q?.question || `Question #${aIdx + 1}`}</p>
                        <p className="p-2 bg-white rounded-xl border border-slate-200 text-slate-800 font-medium">
                          {ans.answer || '(No response provided)'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex justify-end pt-2 shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
          >
            Close Analysis
          </button>
        </div>
      </div>
    </div>
  );
}
