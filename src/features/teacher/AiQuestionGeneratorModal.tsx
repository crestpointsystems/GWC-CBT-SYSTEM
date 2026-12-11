import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Wand2,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle,
  BookOpen,
  Folder,
  Layers,
  HelpCircle,
  Sliders,
  RotateCcw,
  Search,
  Filter,
  Check,
  Edit2,
  X,
  Zap,
} from 'lucide-react';

export interface TopicItem {
  id: string;
  name: string;
  count: number;
}

export interface DifficultyDistribution {
  easy: number;
  medium: number;
  hard: number;
}

interface AiQuestionGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjects: Array<{ id: string; name: string }>;
  classes: Array<{ id: string; name: string }>;
  initialClassId?: string;
  initialSubjectId?: string;
  currentSession: string;
  currentTerm: string;
  token: string;
  addToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  onQuestionsSaved: () => void;
}

export const AiQuestionGeneratorModal: React.FC<AiQuestionGeneratorModalProps> = ({
  isOpen,
  onClose,
  subjects,
  classes,
  initialClassId,
  initialSubjectId,
  currentSession,
  currentTerm,
  token,
  addToast,
  onQuestionsSaved,
}) => {
  // Form Configuration States
  const [selectedClassId, setSelectedClassId] = useState<string>(initialClassId || '');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(initialSubjectId || '');
  const [session, setSession] = useState<string>(currentSession || '2025/2026');
  const [term, setTerm] = useState<string>(currentTerm || 'First Term');
  const [questionType, setQuestionType] = useState<'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'FILL_IN_THE_BLANK'>('MULTIPLE_CHOICE');
  
  // Total questions: Min 10, Max 100
  const [totalQuestions, setTotalQuestions] = useState<number>(10);
  
  // Custom Prompt / Instructions
  const [customPrompt, setCustomPrompt] = useState<string>('');
  
  // Topics list with per-topic question counts
  const [topics, setTopics] = useState<TopicItem[]>([
    { id: 't-1', name: 'General Curriculum', count: 10 }
  ]);
  const [newTopicInput, setNewTopicInput] = useState<string>('');

  // Difficulty distribution
  const [difficulty, setDifficulty] = useState<DifficultyDistribution>({
    easy: 3,
    medium: 5,
    hard: 2,
  });

  // Generation & Preview States
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState<string>('');
  const [generatedQuestions, setGeneratedQuestions] = useState<any[]>([]);
  const [previewSearch, setPreviewSearch] = useState('');
  const [previewFilterTopic, setPreviewFilterTopic] = useState('ALL');
  const [previewFilterDifficulty, setPreviewFilterDifficulty] = useState('ALL');

  // Synchronize selections whenever the modal opens or props update
  useEffect(() => {
    if (isOpen) {
      if (initialClassId) {
        setSelectedClassId(initialClassId);
      } else if (classes.length > 0 && (!selectedClassId || !classes.some(c => c.id === selectedClassId))) {
        setSelectedClassId(classes[0].id);
      }

      if (initialSubjectId) {
        setSelectedSubjectId(initialSubjectId);
      } else if (subjects.length > 0 && (!selectedSubjectId || !subjects.some(s => s.id === selectedSubjectId))) {
        setSelectedSubjectId(subjects[0].id);
      }

      if (currentSession) setSession(currentSession);
      if (currentTerm) setTerm(currentTerm);
    }
  }, [isOpen, initialClassId, initialSubjectId, classes, subjects, currentSession, currentTerm]);

  const selectedClassObj = useMemo(() => {
    return classes.find(c => c.id === selectedClassId);
  }, [classes, selectedClassId]);

  const selectedSubjectObj = useMemo(() => {
    return subjects.find(s => s.id === selectedSubjectId);
  }, [subjects, selectedSubjectId]);

  // Recalculate difficulty distribution when totalQuestions changes
  const autoBalanceDifficulty = (total: number, preset: 'balanced' | 'foundational' | 'rigorous' = 'balanced') => {
    let easyRatio = 0.3;
    let medRatio = 0.5;
    let hardRatio = 0.2;

    if (preset === 'foundational') {
      easyRatio = 0.6;
      medRatio = 0.3;
      hardRatio = 0.1;
    } else if (preset === 'rigorous') {
      easyRatio = 0.2;
      medRatio = 0.4;
      hardRatio = 0.4;
    }

    const easyCount = Math.max(1, Math.round(total * easyRatio));
    const hardCount = Math.max(1, Math.round(total * hardRatio));
    const medCount = Math.max(1, total - easyCount - hardCount);

    setDifficulty({
      easy: easyCount,
      medium: medCount,
      hard: hardCount,
    });
  };

  // Recalculate per-topic counts evenly
  const distributeTopicsEvenly = (targetTotal: number = totalQuestions) => {
    if (topics.length === 0) return;
    const baseCount = Math.floor(targetTotal / topics.length);
    let remainder = targetTotal % topics.length;

    const updated = topics.map((t, idx) => {
      const extra = idx < remainder ? 1 : 0;
      return {
        ...t,
        count: Math.max(1, baseCount + extra),
      };
    });

    setTopics(updated);
  };

  // Handle total questions change (clamped 10 to 100)
  const handleTotalQuestionsChange = (val: number) => {
    const clamped = Math.min(Math.max(val, 10), 100);
    setTotalQuestions(clamped);
    autoBalanceDifficulty(clamped);
    distributeTopicsEvenly(clamped);
  };

  // Add new topic
  const handleAddTopic = () => {
    const trimmed = newTopicInput.trim();
    if (!trimmed) return;
    if (topics.some(t => t.name.toLowerCase() === trimmed.toLowerCase())) {
      addToast('This topic has already been added', 'warning');
      return;
    }

    const newTopic: TopicItem = {
      id: 't-' + Math.random().toString(36).substr(2, 7),
      name: trimmed,
      count: Math.max(1, Math.floor(totalQuestions / (topics.length + 1))),
    };

    const newTopics = [...topics, newTopic];
    setTopics(newTopics);
    setNewTopicInput('');

    // Rebalance counts across all topics
    const baseCount = Math.floor(totalQuestions / newTopics.length);
    const remainder = totalQuestions % newTopics.length;
    setTopics(newTopics.map((t, idx) => ({
      ...t,
      count: Math.max(1, baseCount + (idx < remainder ? 1 : 0))
    })));
  };

  // Remove topic
  const handleRemoveTopic = (id: string) => {
    if (topics.length <= 1) {
      addToast('You must have at least one topic', 'warning');
      return;
    }
    const filtered = topics.filter(t => t.id !== id);
    setTopics(filtered);
    // Rebalance remaining
    const baseCount = Math.floor(totalQuestions / filtered.length);
    const remainder = totalQuestions % filtered.length;
    setTopics(filtered.map((t, idx) => ({
      ...t,
      count: Math.max(1, baseCount + (idx < remainder ? 1 : 0))
    })));
  };

  // Update specific topic count
  const handleTopicCountChange = (id: string, newCount: number) => {
    const updated = topics.map(t => (t.id === id ? { ...t, count: Math.max(1, newCount) } : t));
    setTopics(updated);
  };

  // Validation sums
  const totalTopicAllocated = useMemo(() => {
    return topics.reduce((sum, t) => sum + (Number(t.count) || 0), 0);
  }, [topics]);

  const totalDifficultyAllocated = useMemo(() => {
    return (Number(difficulty.easy) || 0) + (Number(difficulty.medium) || 0) + (Number(difficulty.hard) || 0);
  }, [difficulty]);

  // Topic sum status
  const isTopicSumMatched = totalTopicAllocated === totalQuestions;
  const isDifficultySumMatched = totalDifficultyAllocated === totalQuestions;

  // Append preset chip to custom prompt
  const appendPromptSuggestion = (text: string) => {
    if (!customPrompt.includes(text)) {
      setCustomPrompt(prev => prev ? `${prev}. ${text}` : text);
    }
  };

  // Trigger Gemini AI generation
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedClassId) {
      addToast('Please select a target class folder', 'warning');
      return;
    }

    if (!selectedSubjectId) {
      addToast('Please select a target subject folder', 'warning');
      return;
    }

    if (totalQuestions < 10 || totalQuestions > 100) {
      addToast('Total questions must be between 10 and 100', 'warning');
      return;
    }

    if (topics.length === 0) {
      addToast('Please enter at least one topic', 'warning');
      return;
    }

    setIsGenerating(true);
    setGenerationProgress(`Architecting ${totalQuestions} questions for ${selectedClassObj?.name || 'Class'} ${selectedSubjectObj?.name || 'Subject'}...`);
    setGeneratedQuestions([]);

    try {
      const payload = {
        classId: selectedClassId,
        className: selectedClassObj?.name || '',
        subjectId: selectedSubjectId,
        subjectName: selectedSubjectObj?.name || '',
        totalQuestions,
        prompt: customPrompt.trim(),
        topics: topics.map(t => ({ name: t.name, count: t.count })),
        difficultyDistribution: difficulty,
        type: questionType,
        session,
        term,
      };

      const res = await fetch('/api/teacher/questions/generate-ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success && Array.isArray(data.questions)) {
        const enriched = data.questions.map((q: any) => ({
          ...q,
          classId: selectedClassId,
          subjectId: selectedSubjectId,
          session,
          term,
        }));
        setGeneratedQuestions(enriched);
        addToast(`Successfully generated ${enriched.length} questions for ${selectedClassObj?.name || 'Class'}!`, 'success');
      } else {
        addToast(data.error || 'Failed to generate questions. Please try again.', 'error');
      }
    } catch (err: any) {
      console.error('[AI Generation Network Error]:', err);
      addToast('Network error during AI question generation', 'error');
    } finally {
      setIsGenerating(false);
      setGenerationProgress('');
    }
  };

  // Save generated questions to the database question bank with classId
  const handleSaveToRegistry = async () => {
    if (generatedQuestions.length === 0) {
      addToast('No generated questions to save', 'warning');
      return;
    }

    try {
      const res = await fetch('/api/teacher/questions/bulk-import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rows: generatedQuestions.map(q => ({
            ...q,
            classId: selectedClassId,
            subjectId: selectedSubjectId,
            session,
            term,
          })),
          classId: selectedClassId,
          subjectId: selectedSubjectId,
          session,
          term,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        addToast(
          `Saved ${generatedQuestions.length} AI questions directly into "${selectedClassObj?.name || 'Class'} > ${selectedSubjectObj?.name || 'Subject'}" Question Bank folder!`,
          'success'
        );
        onQuestionsSaved();
        onClose();
      } else {
        addToast(data.error || 'Failed to save generated questions', 'error');
      }
    } catch (err) {
      addToast('Error saving questions to registry', 'error');
    }
  };

  // Filter preview list
  const filteredQuestions = useMemo(() => {
    return generatedQuestions.filter(q => {
      const matchSearch = !previewSearch.trim() ||
        q.content?.toLowerCase().includes(previewSearch.toLowerCase()) ||
        q.topic?.toLowerCase().includes(previewSearch.toLowerCase());

      const matchTopic = previewFilterTopic === 'ALL' || q.topic === previewFilterTopic;
      const matchDiff = previewFilterDifficulty === 'ALL' || q.difficulty === previewFilterDifficulty;

      return matchSearch && matchTopic && matchDiff;
    });
  }, [generatedQuestions, previewSearch, previewFilterTopic, previewFilterDifficulty]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* MODAL HEADER */}
        <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-indigo-50 via-white to-purple-50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
              <Wand2 className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">AI Exam Question Generator</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 border border-indigo-200">
                  Gemini 3.8 Flash
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Generate 10 to 100 curriculum-aligned questions by topic, difficulty, and pedagogical prompts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <form onSubmit={handleGenerate} className="space-y-6">
            {/* 1. SUBJECT, CLASS & CURRICULUM CONTEXT */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                  <BookOpen className="w-4 h-4 text-indigo-600" />
                  <span>1. Question Bank Folder Destination & Format</span>
                </div>
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
                  Class Folder Routing
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {/* Target Class */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">
                    Target Class Folder *
                  </label>
                  <select
                    value={selectedClassId}
                    onChange={e => setSelectedClassId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none cursor-pointer"
                  >
                    <option value="" disabled>Select Class</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Subject Folder */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">
                    Subject Folder *
                  </label>
                  <select
                    value={selectedSubjectId}
                    onChange={e => setSelectedSubjectId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none cursor-pointer"
                  >
                    <option value="" disabled>Select Subject</option>
                    {subjects.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>

                {/* Question Format */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Question Format</label>
                  <select
                    value={questionType}
                    onChange={e => setQuestionType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:border-indigo-500 outline-none cursor-pointer"
                  >
                    <option value="MULTIPLE_CHOICE">Multiple Choice (A, B, C, D)</option>
                    <option value="TRUE_FALSE">True / False</option>
                    <option value="FILL_IN_THE_BLANK">Fill in the Blank</option>
                  </select>
                </div>

                {/* Session */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Session</label>
                  <input
                    type="text"
                    value={session}
                    onChange={e => setSession(e.target.value)}
                    placeholder="e.g. 2025/2026"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:border-indigo-500 outline-none"
                  />
                </div>

                {/* Term */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Term</label>
                  <select
                    value={term}
                    onChange={e => setTerm(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:border-indigo-500 outline-none cursor-pointer"
                  >
                    <option value="First Term">First Term</option>
                    <option value="Second Term">Second Term</option>
                    <option value="Third Term">Third Term</option>
                  </select>
                </div>
              </div>

              {/* Destination Folder Path Preview Indicator */}
              <div className="flex items-center gap-2 p-2.5 bg-indigo-50/60 border border-indigo-150 rounded-xl text-xs text-indigo-950 font-medium">
                <Folder className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="truncate">
                  Destination Folder: <span className="font-bold">{session || '2025/2026'}</span> ➔ <span className="font-bold">{term || 'Term'}</span> ➔ <span className="font-bold text-blue-700 bg-blue-100/70 px-1.5 py-0.5 rounded border border-blue-200">{selectedClassObj?.name || 'Select Class'}</span> ➔ <span className="font-bold text-indigo-700 bg-indigo-100/70 px-1.5 py-0.5 rounded border border-indigo-200">{selectedSubjectObj?.name || 'Select Subject'}</span>
                </span>
              </div>
            </div>

            {/* 2. TOTAL QUESTIONS (10 to 100) */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <span>2. Total Questions to Generate (Min 10, Max 100)</span>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 bg-indigo-600 text-white rounded-lg shadow-2xs">
                  {totalQuestions} Questions
                </span>
              </div>

              {/* Slider & Direct Input */}
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={totalQuestions}
                  onChange={e => handleTotalQuestionsChange(Number(e.target.value))}
                  className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={totalQuestions}
                  onChange={e => handleTotalQuestionsChange(Number(e.target.value))}
                  className="w-20 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-center text-indigo-700 focus:border-indigo-500 outline-none"
                />
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-medium text-slate-500">Quick Select:</span>
                {[10, 20, 30, 40, 50, 75, 100].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handleTotalQuestionsChange(val)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      totalQuestions === val
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. TOPICS SPECIFICATION (Add topics & per-topic questions) */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                  <Sliders className="w-4 h-4 text-indigo-600" />
                  <span>3. Topics Breakdown & Questions Per Topic</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    isTopicSumMatched
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}>
                    Allocated: {totalTopicAllocated} / {totalQuestions}
                  </span>

                  <button
                    type="button"
                    onClick={() => distributeTopicsEvenly()}
                    className="px-2.5 py-1 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors flex items-center gap-1"
                    title="Evenly divide the total questions among all topics"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Distribute Evenly
                  </button>
                </div>
              </div>

              {/* Add Topic Bar */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTopicInput}
                  onChange={e => setNewTopicInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTopic();
                    }
                  }}
                  placeholder="Type a topic (e.g. Thermodynamics, Cell Division, Quadratic Functions) and press Add..."
                  className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:border-indigo-500 outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddTopic}
                  disabled={!newTopicInput.trim()}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Topic
                </button>
              </div>

              {/* Topic List */}
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {topics.map((t, idx) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-2.5 hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px] flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-semibold text-slate-800">{t.name}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200">
                        <label className="text-[10px] font-medium text-slate-500">Questions:</label>
                        <input
                          type="number"
                          min={1}
                          max={totalQuestions}
                          value={t.count}
                          onChange={e => handleTopicCountChange(t.id, Number(e.target.value))}
                          className="w-12 bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs font-bold text-center text-indigo-700 outline-none"
                        />
                      </div>

                      {topics.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveTopic(t.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Remove topic"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4. DIFFICULTY LEVEL DISTRIBUTION */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                  <Sliders className="w-4 h-4 text-indigo-600" />
                  <span>4. Number of Questions Per Difficulty Level</span>
                </div>

                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  isDifficultySumMatched
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                }`}>
                  Difficulty Sum: {totalDifficultyAllocated} / {totalQuestions}
                </span>
              </div>

              {/* Difficulty Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-emerald-700">Easy Questions</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-100">
                      {Math.round((difficulty.easy / totalQuestions) * 100 || 0)}%
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={totalQuestions}
                    value={difficulty.easy}
                    onChange={e => setDifficulty(prev => ({ ...prev, easy: Number(e.target.value) }))}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:bg-white outline-none"
                  />
                  <p className="text-[10px] text-slate-400">Recall, definitions & direct facts</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-amber-700">Medium Questions</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold border border-amber-100">
                      {Math.round((difficulty.medium / totalQuestions) * 100 || 0)}%
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={totalQuestions}
                    value={difficulty.medium}
                    onChange={e => setDifficulty(prev => ({ ...prev, medium: Number(e.target.value) }))}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:bg-white outline-none"
                  />
                  <p className="text-[10px] text-slate-400">Application, formulas & interpretation</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-rose-700">Hard Questions</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold border border-rose-100">
                      {Math.round((difficulty.hard / totalQuestions) * 100 || 0)}%
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={totalQuestions}
                    value={difficulty.hard}
                    onChange={e => setDifficulty(prev => ({ ...prev, hard: Number(e.target.value) }))}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:bg-white outline-none"
                  />
                  <p className="text-[10px] text-slate-400">Complex reasoning & multi-step problems</p>
                </div>
              </div>

              {/* Presets */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-medium text-slate-500">Preset Ratios:</span>
                <button
                  type="button"
                  onClick={() => autoBalanceDifficulty(totalQuestions, 'balanced')}
                  className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white hover:bg-slate-200 text-slate-700 border border-slate-200"
                >
                  Balanced (30-50-20)
                </button>
                <button
                  type="button"
                  onClick={() => autoBalanceDifficulty(totalQuestions, 'foundational')}
                  className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white hover:bg-slate-200 text-slate-700 border border-slate-200"
                >
                  Foundational (60-30-10)
                </button>
                <button
                  type="button"
                  onClick={() => autoBalanceDifficulty(totalQuestions, 'rigorous')}
                  className="px-2.5 py-1 rounded-md text-xs font-semibold bg-white hover:bg-slate-200 text-slate-700 border border-slate-200"
                >
                  Rigorous (20-40-40)
                </button>
              </div>
            </div>

            {/* 5. CUSTOM TEACHER PROMPT & INSTRUCTIONS */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <HelpCircle className="w-4 h-4 text-indigo-600" />
                <span>5. Custom Prompt & Pedagogical Instructions</span>
              </div>

              <textarea
                value={customPrompt}
                onChange={e => setCustomPrompt(e.target.value)}
                placeholder="Enter specific guidance for the AI, e.g. 'Align strictly with WAEC syllabus format, include calculation problems with numerical options, avoid negative questions like NOT, and provide clear step-by-step explanations for each option.'"
                rows={3}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:border-indigo-500 outline-none resize-y"
              />

              {/* Quick Prompt Tags */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500">Quick Tags:</span>
                {[
                  'WAEC Standard Style',
                  'Include Step-by-Step Math',
                  'Real-World Case Studies',
                  'Challenging Distractors',
                  'No Negative Questions (NOT)',
                ].map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => appendPromptSuggestion(tag)}
                    className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 border border-slate-200 transition-colors"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* SUBMIT GENERATION BUTTON */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isGenerating || !selectedClassId || !selectedSubjectId}
                className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Generating {totalQuestions} Questions via Gemini AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate {totalQuestions} Questions for {selectedClassObj?.name || 'Class'}</span>
                  </>
                )}
              </button>
              {generationProgress && (
                <p className="text-center text-xs text-indigo-600 font-medium mt-2 animate-pulse">
                  {generationProgress}
                </p>
              )}
            </div>
          </form>

          {/* 6. GENERATED QUESTIONS REVIEW & EDITING AREA */}
          {generatedQuestions.length > 0 && (
            <div className="space-y-4 pt-6 border-t border-slate-200 animate-in fade-in duration-300">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                    <Check className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-emerald-950">
                      Draft Preview ({generatedQuestions.length} Items Ready)
                    </h3>
                    <p className="text-xs text-emerald-700">
                      Destination Folder: <b>{session}</b> ➔ <b>{term}</b> ➔ <b>{selectedClassObj?.name || 'Class'}</b> ➔ <b>{selectedSubjectObj?.name || 'Subject'}</b>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSaveToRegistry}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-2 transition-all cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  Save All {generatedQuestions.length} Questions to &quot;{selectedClassObj?.name || 'Class'}&quot;
                </button>
              </div>

              {/* Filtering bar */}
              <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={previewSearch}
                    onChange={e => setPreviewSearch(e.target.value)}
                    placeholder="Search in generated draft questions..."
                    className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none"
                  />
                </div>

                <select
                  value={previewFilterTopic}
                  onChange={e => setPreviewFilterTopic(e.target.value)}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none"
                >
                  <option value="ALL">All Topics</option>
                  {topics.map(t => (
                    <option key={t.id} value={t.name}>{t.name}</option>
                  ))}
                </select>

                <select
                  value={previewFilterDifficulty}
                  onChange={e => setPreviewFilterDifficulty(e.target.value)}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none"
                >
                  <option value="ALL">All Difficulties</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>

                <span className="text-[11px] text-slate-400 font-medium ml-auto">
                  Showing {filteredQuestions.length} of {generatedQuestions.length}
                </span>
              </div>

              {/* Question Cards List */}
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {filteredQuestions.map((q, idx) => (
                  <div
                    key={q.id || idx}
                    className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-2xs hover:border-indigo-300 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-400 text-xs">#{idx + 1}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                          {selectedClassObj?.name || 'Class'}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700">
                          {q.topic || 'General'}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          q.difficulty === 'Hard'
                            ? 'bg-rose-50 text-rose-700'
                            : q.difficulty === 'Medium'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {q.difficulty || 'Medium'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setGeneratedQuestions(prev => prev.filter((_, i) => i !== idx));
                        }}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="Remove question from draft"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Question Content */}
                    <textarea
                      value={q.content}
                      onChange={e => {
                        const updated = [...generatedQuestions];
                        updated[idx].content = e.target.value;
                        setGeneratedQuestions(updated);
                      }}
                      rows={2}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:bg-white outline-none"
                    />

                    {/* Options (if multiple choice) */}
                    {q.type === 'MULTIPLE_CHOICE' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50/70 p-2.5 rounded-lg border border-slate-100">
                        {['A', 'B', 'C', 'D'].map(opt => {
                          const field = `option${opt}`;
                          const isCorrect = q.correctAnswer === opt;
                          return (
                            <div key={opt} className="flex items-center gap-1.5">
                              <span className={`text-xs font-bold w-5 h-5 rounded flex items-center justify-center ${
                                isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                              }`}>
                                {opt}
                              </span>
                              <input
                                type="text"
                                value={q[field] || ''}
                                onChange={e => {
                                  const updated = [...generatedQuestions];
                                  updated[idx][field] = e.target.value;
                                  setGeneratedQuestions(updated);
                                }}
                                className="flex-1 px-2 py-1 bg-white border border-slate-200 rounded text-xs outline-none"
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Correct Answer & Explanation */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Correct Answer</label>
                        <select
                          value={q.correctAnswer}
                          onChange={e => {
                            const updated = [...generatedQuestions];
                            updated[idx].correctAnswer = e.target.value;
                            setGeneratedQuestions(updated);
                          }}
                          className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-bold text-emerald-700 outline-none"
                        >
                          {['A', 'B', 'C', 'D'].map(opt => (
                            <option key={opt} value={opt}>Option {opt}</option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Academic Explanation</label>
                        <input
                          type="text"
                          value={q.explanation || ''}
                          onChange={e => {
                            const updated = [...generatedQuestions];
                            updated[idx].explanation = e.target.value;
                            setGeneratedQuestions(updated);
                          }}
                          className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>

          {generatedQuestions.length > 0 && (
            <button
              type="button"
              onClick={handleSaveToRegistry}
              className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <CheckCircle className="w-4 h-4" />
              Save {generatedQuestions.length} Questions to &quot;{selectedClassObj?.name || 'Class'}&quot; Folder
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AiQuestionGeneratorModal;
