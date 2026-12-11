/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Plus, Trash2, AlertCircle, CheckCircle2, Wand2, 
  HelpCircle, Layers, Split, Info, CheckSquare, Square
} from 'lucide-react';
import { ExamType, TheoryConfig, TheoryQuestion, TheorySubPart } from '../../types';
import RichTextEditor from '../../components/RichTextEditor';

interface TheoryExamBuilderProps {
  examType: ExamType;
  onExamTypeChange: (type: ExamType) => void;
  totalObjectiveMarks: number;
  onTotalObjectiveMarksChange: (marks: number) => void;
  totalTheoryMarks: number;
  onTotalTheoryMarksChange: (marks: number) => void;
  theoryConfig: TheoryConfig;
  onTheoryConfigChange: (config: TheoryConfig) => void;
  objectiveQuestionCount: number;
}

export default function TheoryExamBuilder({
  examType,
  onExamTypeChange,
  totalObjectiveMarks,
  onTotalObjectiveMarksChange,
  totalTheoryMarks,
  onTotalTheoryMarksChange,
  theoryConfig,
  onTheoryConfigChange,
  objectiveQuestionCount
}: TheoryExamBuilderProps) {

  const questions = theoryConfig.questions || [];
  const compulsoryQuestions = questions.filter(q => q.isCompulsory);
  const optionalQuestions = questions.filter(q => !q.isCompulsory);
  const compulsoryCount = compulsoryQuestions.length;
  const compulsoryMarksSum = compulsoryQuestions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);

  const totalQuestionsToAnswer = theoryConfig.totalQuestionsToAnswer || questions.length || 1;
  const optionalToAnswer = Math.max(0, totalQuestionsToAnswer - compulsoryCount);

  // Suggested equal marks calculation for non-compulsory questions
  const remainingTheoryMarks = Math.max(0, totalTheoryMarks - compulsoryMarksSum);
  const suggestedOptionalMarks = optionalToAnswer > 0 
    ? Number((remainingTheoryMarks / optionalToAnswer).toFixed(2))
    : 0;

  const handleApplySuggestedMarks = () => {
    if (suggestedOptionalMarks <= 0 || optionalQuestions.length === 0) return;
    const updatedQuestions = questions.map(q => {
      if (q.isCompulsory) return q;
      return { ...q, marks: suggestedOptionalMarks };
    });
    onTheoryConfigChange({
      ...theoryConfig,
      totalTheoryMarks,
      questions: updatedQuestions
    });
  };

  const handleAddQuestion = () => {
    const nextNumber = questions.length + 1;
    const newQuestion: TheoryQuestion = {
      id: `tq-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      questionNumber: nextNumber,
      isCompulsory: false,
      hasSubParts: false,
      content: '',
      marks: suggestedOptionalMarks > 0 ? suggestedOptionalMarks : 10,
      subParts: []
    };

    onTheoryConfigChange({
      ...theoryConfig,
      questions: [...questions, newQuestion],
      totalQuestionsToAnswer: theoryConfig.totalQuestionsToAnswer || (questions.length + 1)
    });
  };

  const handleRemoveQuestion = (idx: number) => {
    const updated = questions.filter((_, i) => i !== idx).map((q, i) => ({
      ...q,
      questionNumber: i + 1
    }));
    onTheoryConfigChange({
      ...theoryConfig,
      questions: updated,
      totalQuestionsToAnswer: Math.min(theoryConfig.totalQuestionsToAnswer || 1, updated.length || 1)
    });
  };

  const handleUpdateQuestion = (idx: number, updates: Partial<TheoryQuestion>) => {
    const updated = [...questions];
    updated[idx] = { ...updated[idx], ...updates };
    onTheoryConfigChange({
      ...theoryConfig,
      questions: updated
    });
  };

  const handleAddSubPart = (qIdx: number) => {
    const q = questions[qIdx];
    const subParts = q.subParts || [];
    const alphabet = 'abcdefghijklmnopqrstuvwxyz';
    const nextLabel = alphabet[subParts.length % alphabet.length] || `part-${subParts.length + 1}`;
    
    const newSubPart: TheorySubPart = {
      id: `tsp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      label: nextLabel,
      content: '',
      marks: 5
    };

    handleUpdateQuestion(qIdx, {
      hasSubParts: true,
      subParts: [...subParts, newSubPart]
    });
  };

  const handleRemoveSubPart = (qIdx: number, pIdx: number) => {
    const q = questions[qIdx];
    const subParts = (q.subParts || []).filter((_, i) => i !== pIdx);
    handleUpdateQuestion(qIdx, {
      subParts,
      hasSubParts: subParts.length > 0
    });
  };

  const handleUpdateSubPart = (qIdx: number, pIdx: number, updates: Partial<TheorySubPart>) => {
    const q = questions[qIdx];
    const subParts = [...(q.subParts || [])];
    subParts[pIdx] = { ...subParts[pIdx], ...updates };
    
    // Calculate sum of subpart marks to auto-update parent question marks (rounded to 2 decimal places)
    const subPartSum = Math.round(subParts.reduce((sum, sp) => sum + (Number(sp.marks) || 0), 0) * 100) / 100;
    handleUpdateQuestion(qIdx, {
      subParts,
      marks: subPartSum > 0 ? subPartSum : q.marks
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Exam Type Selector */}
      <div>
        <label className="block text-sm font-semibold text-neutral-800 mb-2">
          Examination Structure & Section Mode <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onExamTypeChange('OBJECTIVE_ONLY')}
            className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
              examType === 'OBJECTIVE_ONLY'
                ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900 ring-2 ring-indigo-500/20'
                : 'border-neutral-200 hover:border-neutral-300 bg-white text-neutral-700'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-sm">Objective Only</span>
                {examType === 'OBJECTIVE_ONLY' && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
              </div>
              <p className="text-xs text-neutral-500">
                Standard multiple-choice, true/false, or fill-in questions from the question bank.
              </p>
            </div>
            <div className="mt-3 text-[11px] font-medium text-neutral-600 bg-white/80 px-2 py-1 rounded border border-neutral-200/60 inline-block w-fit">
              Question Bank Driven
            </div>
          </button>

          <button
            type="button"
            onClick={() => onExamTypeChange('THEORY_ONLY')}
            className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
              examType === 'THEORY_ONLY'
                ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900 ring-2 ring-indigo-500/20'
                : 'border-neutral-200 hover:border-neutral-300 bg-white text-neutral-700'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-sm">Theory / Essay Only</span>
                {examType === 'THEORY_ONLY' && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
              </div>
              <p className="text-xs text-neutral-500">
                Long-form written responses entered directly during exam creation. Graded by teacher.
              </p>
            </div>
            <div className="mt-3 text-[11px] font-medium text-neutral-600 bg-white/80 px-2 py-1 rounded border border-neutral-200/60 inline-block w-fit">
              Manual Teacher Broadsheet
            </div>
          </button>

          <button
            type="button"
            onClick={() => onExamTypeChange('HYBRID')}
            className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
              examType === 'HYBRID'
                ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900 ring-2 ring-indigo-500/20'
                : 'border-neutral-200 hover:border-neutral-300 bg-white text-neutral-700'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-sm">Hybrid (Obj + Theory)</span>
                {examType === 'HYBRID' && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
              </div>
              <p className="text-xs text-neutral-500">
                Candidates select which section to start with. Sections share time and combine into a unified total.
              </p>
            </div>
            <div className="mt-3 text-[11px] font-medium text-indigo-700 bg-indigo-100/80 px-2 py-1 rounded border border-indigo-200 inline-block w-fit">
              Unified Timer & Scoring
            </div>
          </button>
        </div>
      </div>

      {/* 2. Marks Distribution Configuration */}
      {(examType === 'HYBRID' || examType === 'THEORY_ONLY') && (
        <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-neutral-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              Theory Section Scoring & Configuration
            </h4>
            {examType === 'HYBRID' && (
              <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-100 text-indigo-800 rounded-full">
                Hybrid Assessment: Total {Number(totalObjectiveMarks || 0) + Number(totalTheoryMarks || 0)} Pts
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {examType === 'HYBRID' && (
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Total Objective Points
                </label>
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  value={totalObjectiveMarks || ''}
                  onChange={e => onTotalObjectiveMarksChange(Number(e.target.value))}
                  placeholder="e.g. 30"
                  className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-lg text-sm text-neutral-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                <span className="text-[11px] text-neutral-500 mt-1 block">
                  {objectiveQuestionCount} bank question(s) selected
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Total Theory Points <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0.1"
                step="any"
                value={totalTheoryMarks || ''}
                onChange={e => {
                  const val = Number(e.target.value);
                  onTotalTheoryMarksChange(val);
                  onTheoryConfigChange({ ...theoryConfig, totalTheoryMarks: val });
                }}
                placeholder="e.g. 40"
                className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-lg text-sm text-neutral-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <span className="text-[11px] text-neutral-500 mt-1 block">
                Total possible marks for theory
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Total Questions Student Must Answer <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                max={Math.max(1, questions.length)}
                value={theoryConfig.totalQuestionsToAnswer || ''}
                onChange={e => {
                  const val = Math.max(1, Number(e.target.value));
                  onTheoryConfigChange({ ...theoryConfig, totalQuestionsToAnswer: val });
                }}
                placeholder="e.g. 3"
                className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-lg text-sm text-neutral-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <span className="text-[11px] text-neutral-500 mt-1 block">
                Out of {questions.length} total question(s) set
              </span>
            </div>
          </div>

          {/* Automatic Score Suggestion Card */}
          {questions.length > 0 && (
            <div className="bg-white border border-indigo-100 rounded-lg p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-neutral-900">Equal Points Distribution Helper:</span>
                  <span className="text-neutral-500">
                    Compulsory: {compulsoryCount} ({compulsoryMarksSum} pts) | Optional to answer: {optionalToAnswer}
                  </span>
                </div>
                <p className="text-neutral-600">
                  Except for compulsory questions, all other questions should carry equal weight. Suggested per optional question: <strong className="text-indigo-700 font-semibold">{suggestedOptionalMarks} marks</strong>.
                </p>
              </div>

              {optionalQuestions.length > 0 && suggestedOptionalMarks > 0 && (
                <button
                  type="button"
                  onClick={handleApplySuggestedMarks}
                  className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-medium rounded-lg border border-indigo-200 transition-colors flex items-center gap-1.5 whitespace-nowrap shadow-sm"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Auto-Assign {suggestedOptionalMarks} Pts
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. Theory Questions Entry Section */}
      {(examType === 'HYBRID' || examType === 'THEORY_ONLY') && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-neutral-900">Theory Questions</h3>
              <p className="text-xs text-neutral-500">
                Enter each theory question prompt, assign points, and designate compulsory items.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddQuestion}
              className="px-3.5 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Question {questions.length + 1}
            </button>
          </div>

          {questions.length === 0 ? (
            <div className="p-8 border-2 border-dashed border-neutral-200 rounded-xl text-center">
              <Layers className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-neutral-700">No theory questions configured yet</p>
              <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto">
                Theory questions are created directly on this exam paper. Click "Add Question" above to begin setting your theory prompts.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q, qIdx) => {
                const subParts = q.subParts || [];
                const subPartsSum = Math.round(subParts.reduce((sum, sp) => sum + (Number(sp.marks) || 0), 0) * 100) / 100;
                const isSubPartsBalanced = !q.hasSubParts || Math.abs(subPartsSum - Number(q.marks)) < 0.001;

                return (
                  <div
                    key={q.id || qIdx}
                    className={`border rounded-xl p-4 sm:p-5 transition-all bg-white ${
                      q.isCompulsory ? 'border-amber-300 ring-1 ring-amber-200' : 'border-neutral-200'
                    }`}
                  >
                    {/* Header Row: Question #, Compulsory Toggle, Points, Delete */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-100 mb-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-base text-neutral-900">
                           Question {q.questionNumber || qIdx + 1}
                        </span>
                        {q.isCompulsory && (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[11px] font-semibold rounded-md border border-amber-200">
                            COMPULSORY
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        {/* Compulsory Toggle */}
                        <label className="flex items-center gap-1.5 text-xs text-neutral-700 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(q.isCompulsory)}
                            onChange={e => handleUpdateQuestion(qIdx, { isCompulsory: e.target.checked })}
                            className="rounded border-neutral-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                          />
                          <span className="font-medium">Compulsory Question</span>
                        </label>

                        {/* Multi-part Toggle */}
                        <label className="flex items-center gap-1.5 text-xs text-neutral-700 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(q.hasSubParts)}
                            onChange={e => {
                              const checked = e.target.checked;
                              if (checked && (!q.subParts || q.subParts.length === 0)) {
                                handleAddSubPart(qIdx);
                              } else {
                                handleUpdateQuestion(qIdx, { hasSubParts: checked });
                              }
                            }}
                            className="rounded border-neutral-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                          />
                          <span className="font-medium">Multi-part (1a, 1b...)</span>
                        </label>

                        {/* Question Total Marks */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-neutral-600">Marks:</span>
                          <input
                            type="number"
                            min="0.1"
                            step="any"
                            value={q.marks || ''}
                            onChange={e => handleUpdateQuestion(qIdx, { marks: Number(e.target.value) })}
                            className="w-18 px-2 py-1 border border-neutral-300 rounded text-xs text-center font-bold text-neutral-900 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                          />
                        </div>

                        {/* Delete Question */}
                        <button
                          type="button"
                          onClick={() => handleRemoveQuestion(qIdx)}
                          className="p-1.5 text-neutral-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                          title="Remove Question"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Main Question Content Editor */}
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-neutral-700">
                        {q.hasSubParts ? 'Main Question Prompt / Instructions' : 'Question Prompt & Requirements'}
                      </label>
                      <RichTextEditor
                        mode="TEACHER"
                        value={q.content || ''}
                        onChange={(val: any) => {
                          const htmlVal = typeof val === 'string' ? val : (val?.html ?? '');
                          handleUpdateQuestion(qIdx, { content: htmlVal });
                        }}
                        placeholder={`Type the question details for Question ${q.questionNumber || qIdx + 1}... Use Math Assistant to insert LaTeX formulas or tables.`}
                        minHeight="140px"
                      />
                    </div>

                    {/* Sub-Parts Section (1a, 1b, 1c) */}
                    {q.hasSubParts && (
                      <div className="mt-4 pt-4 border-t border-neutral-100 bg-neutral-50/50 rounded-lg p-3 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                              Sub-Questions (Parts)
                            </span>
                            {!isSubPartsBalanced && (
                              <span className="text-[11px] text-red-600 font-medium flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5" />
                                Parts sum ({subPartsSum}) ≠ Total ({q.marks})
                              </span>
                            )}
                            {isSubPartsBalanced && subParts.length > 0 && (
                              <span className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Balanced ({subPartsSum}/{q.marks} pts)
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddSubPart(qIdx)}
                            className="px-2.5 py-1 text-xs font-semibold bg-white border border-neutral-200 hover:bg-neutral-100 rounded text-neutral-700 flex items-center gap-1 shadow-2xs"
                          >
                            <Plus className="w-3 h-3" />
                            Add Sub-part ({q.questionNumber || qIdx + 1}{String.fromCharCode(97 + (q.subParts?.length || 0))})
                          </button>
                        </div>

                        {subParts.map((sp, pIdx) => (
                          <div
                            key={sp.id || pIdx}
                            className="flex flex-col sm:flex-row items-start gap-2 bg-white border border-neutral-200 rounded-lg p-2.5 shadow-2xs"
                          >
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                              <span className="font-bold text-xs text-neutral-800 bg-neutral-100 px-2 py-1 rounded border border-neutral-200 uppercase">
                                {q.questionNumber || qIdx + 1}{sp.label}
                              </span>
                              <div className="flex items-center gap-1 sm:hidden ml-auto">
                                <input
                                  type="number"
                                  min="0.1"
                                  step="any"
                                  value={sp.marks || ''}
                                  onChange={e => handleUpdateSubPart(qIdx, pIdx, { marks: Number(e.target.value) })}
                                  className="w-16 px-1.5 py-1 border border-neutral-300 rounded text-xs text-center font-bold"
                                />
                                <span className="text-[11px] text-neutral-500">pts</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSubPart(qIdx, pIdx)}
                                  className="p-1 text-neutral-400 hover:text-red-500"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="flex-1 w-full">
                              <input
                                type="text"
                                value={sp.content || ''}
                                onChange={e => handleUpdateSubPart(qIdx, pIdx, { content: e.target.value })}
                                placeholder={`Sub-question text for ${q.questionNumber || qIdx + 1}${sp.label}...`}
                                className="w-full px-2.5 py-1.5 text-xs border border-neutral-300 rounded focus:ring-1 focus:ring-indigo-500 focus:outline-none text-neutral-900"
                              />
                            </div>

                            <div className="hidden sm:flex items-center gap-2">
                              <input
                                type="number"
                                min="0.1"
                                step="any"
                                value={sp.marks || ''}
                                onChange={e => handleUpdateSubPart(qIdx, pIdx, { marks: Number(e.target.value) })}
                                className="w-16 px-1.5 py-1.5 border border-neutral-300 rounded text-xs text-center font-bold text-neutral-900 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                              />
                              <span className="text-xs text-neutral-500 font-medium">pts</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveSubPart(qIdx, pIdx)}
                                className="p-1.5 text-neutral-400 hover:text-red-500 rounded hover:bg-neutral-100"
                                title="Remove Sub-part"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
