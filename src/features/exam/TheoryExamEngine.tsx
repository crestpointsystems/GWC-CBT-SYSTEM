/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, 
  RotateCcw, Info, ArrowLeft, ArrowRight, Bookmark, Layers
} from 'lucide-react';
import { Exam, TheoryConfig, TheoryQuestion, StudentTheoryResponse } from '../../types';
import RichTextEditor from '../../components/RichTextEditor';
import RichTextDisplay from '../../components/common/RichTextDisplay';

interface TheoryExamEngineProps {
  exam: Exam;
  theoryConfig: TheoryConfig;
  theoryAnswers: Record<string, StudentTheoryResponse>;
  onUpdateTheoryAnswer: (questionId: string, response: StudentTheoryResponse) => void;
  onNavigateToObjective?: () => void;
  isHybrid?: boolean;
}

export default function TheoryExamEngine({
  exam,
  theoryConfig,
  theoryAnswers,
  onUpdateTheoryAnswer,
  onNavigateToObjective,
  isHybrid
}: TheoryExamEngineProps) {
  const questions: TheoryQuestion[] = theoryConfig.questions || [];
  const [currentQIdx, setCurrentQIdx] = useState(0);

  const totalQuestionsToAnswer = theoryConfig.totalQuestionsToAnswer || questions.length || 1;
  const compulsoryQuestions = useMemo(() => questions.filter(q => q.isCompulsory), [questions]);
  const optionalQuestions = useMemo(() => questions.filter(q => !q.isCompulsory), [questions]);
  
  const compulsoryCount = compulsoryQuestions.length;
  const maxOptionalAllowed = Math.max(0, totalQuestionsToAnswer - compulsoryCount);

  // Helper: check if a question is answered
  const isQuestionAnswered = (qId: string) => {
    const ans = theoryAnswers[qId];
    if (!ans) return false;
    if (ans.text && ans.text.trim().length > 0) return true;
    if (ans.subPartTexts) {
      return Object.values(ans.subPartTexts).some(val => val && val.trim().length > 0);
    }
    return false;
  };

  // Count answered compulsory and optional questions
  const answeredCompulsoryCount = compulsoryQuestions.filter(q => isQuestionAnswered(q.id)).length;
  const answeredOptionalCount = optionalQuestions.filter(q => isQuestionAnswered(q.id)).length;
  const totalAnsweredCount = answeredCompulsoryCount + answeredOptionalCount;

  const currentQ = questions[currentQIdx] || questions[0];
  const currentQAnswer = currentQ ? theoryAnswers[currentQ.id] : undefined;
  const isCurrentAnswered = currentQ ? isQuestionAnswered(currentQ.id) : false;

  // Check if current question is locked due to answering maximum allowed optional questions
  const isOptionalLimitReached = !currentQ?.isCompulsory && 
    !isCurrentAnswered && 
    answeredOptionalCount >= maxOptionalAllowed && 
    maxOptionalAllowed > 0;

  // Update direct text answer
  const handleUpdateDirectText = (text: string) => {
    if (!currentQ) return;
    onUpdateTheoryAnswer(currentQ.id, {
      questionId: currentQ.id,
      text,
      subPartTexts: currentQAnswer?.subPartTexts || {}
    });
  };

  // Update subpart text answer
  const handleUpdateSubPartText = (subPartId: string, text: string) => {
    if (!currentQ) return;
    const existingSubParts = currentQAnswer?.subPartTexts || {};
    onUpdateTheoryAnswer(currentQ.id, {
      questionId: currentQ.id,
      text: currentQAnswer?.text || '',
      subPartTexts: {
        ...existingSubParts,
        [subPartId]: text
      }
    });
  };

  // Clear answer for current question
  const handleClearAnswer = () => {
    if (!currentQ) return;
    onUpdateTheoryAnswer(currentQ.id, {
      questionId: currentQ.id,
      text: '',
      subPartTexts: {}
    });
  };

  if (questions.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-neutral-500">
        No theory questions configured for this exam paper.
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-neutral-50">
      {/* Left Workspace: Main Question & Answering Area */}
      <div className="flex-1 flex flex-col justify-between bg-white border-r border-neutral-200 overflow-y-auto">
        <div className="max-w-4xl mx-auto w-full p-4 sm:p-8 space-y-6">
          
          {/* Section & Question Progress Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-200">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-neutral-100 rounded-lg text-xs font-bold text-neutral-700">
                Theory Question {currentQ.questionNumber || currentQIdx + 1} of {questions.length}
              </span>
              {currentQ.isCompulsory ? (
                <span className="px-2.5 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 rounded-md text-[11px] font-bold">
                  COMPULSORY (MUST BE ANSWERED)
                </span>
              ) : (
                <span className="px-2.5 py-0.5 bg-neutral-100 text-neutral-600 rounded-md text-[11px] font-medium">
                  Optional Choice
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-neutral-600 font-mono bg-neutral-50 px-2.5 py-1 rounded border border-neutral-200">
                Weight: {currentQ.marks} Marks
              </span>
              {isCurrentAnswered && (
                <button
                  type="button"
                  onClick={handleClearAnswer}
                  className="text-xs text-red-600 hover:text-red-700 font-medium flex items-center gap-1 hover:underline cursor-pointer"
                  title="Clear this answer so you can answer a different optional question"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear Answer
                </button>
              )}
            </div>
          </div>

          {/* Rule Limit Warning if student has answered the maximum allowed optional questions */}
          {isOptionalLimitReached && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-xs text-amber-900 shadow-2xs">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold">Optional Answer Limit Reached</div>
                <p>
                  You have already answered the maximum required number of optional questions ({maxOptionalAllowed} of {maxOptionalAllowed}).
                </p>
                <p className="text-amber-800">
                  Under the examination rules, candidates cannot answer more than the required number of questions. If you wish to answer this question instead, navigate to one of your previously answered optional questions and click <strong>"Clear Answer"</strong>.
                </p>
              </div>
            </div>
          )}

          {/* Question Prompt Display */}
          <div className="bg-neutral-50 rounded-xl p-4 sm:p-5 border border-neutral-200 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Question Prompt:
            </div>
            <RichTextDisplay
              content={currentQ.content || '<em>No prompt text</em>'}
              className="text-sm sm:text-base font-normal text-neutral-900 leading-relaxed"
            />
          </div>

          {/* Answering Area: Direct vs Multi-part */}
          {!currentQ.hasSubParts ? (
            /* Direct Question Response */
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                  Your Answer / Essay Response:
                </label>
                <span className="text-xs text-neutral-500">
                  {currentQAnswer?.text ? 'Saved continuously' : 'Not answered yet'}
                </span>
              </div>

              {isOptionalLimitReached ? (
                <div className="p-6 bg-neutral-100 border border-dashed border-neutral-300 rounded-xl text-center text-neutral-500 text-xs italic">
                  Input locked because maximum optional question quota is reached. Clear an existing answer to unlock.
                </div>
              ) : (
                <RichTextEditor
                  mode="STUDENT"
                  value={currentQAnswer?.text || ''}
                  onChange={(val: any) => handleUpdateDirectText(typeof val === 'string' ? val : (val?.html ?? ''))}
                  placeholder="Type your comprehensive written answer here. Use the Math Assistant to type equations ($x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}$), fractions, and formatting..."
                  minHeight="220px"
                  showCounts={true}
                />
              )}
            </div>
          ) : (
            /* Multi-Part Sub-Questions (1a, 1b, 1c...) */
            <div className="space-y-5">
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-700">
                Answer each sub-part below:
              </div>

              {(currentQ.subParts || []).map((sp, pIdx) => {
                const subPartAnswer = currentQAnswer?.subPartTexts?.[sp.id] || '';

                return (
                  <div 
                    key={sp.id || pIdx} 
                    className="p-4 bg-white border border-neutral-200 rounded-xl space-y-3 shadow-2xs"
                  >
                    <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
                      <span className="font-bold text-xs uppercase px-2 py-0.5 bg-neutral-100 text-neutral-800 rounded border border-neutral-200">
                        Part {currentQ.questionNumber || currentQIdx + 1}{sp.label}
                      </span>
                      <span className="text-xs font-bold text-neutral-600 bg-neutral-50 px-2 py-0.5 rounded border border-neutral-200">
                        {sp.marks} Marks
                      </span>
                    </div>

                    <RichTextDisplay
                      content={sp.content || '<em>Sub-question text</em>'}
                      className="text-xs sm:text-sm text-neutral-800 font-medium"
                    />

                    {isOptionalLimitReached ? (
                      <div className="p-4 bg-neutral-100 border border-dashed border-neutral-300 rounded-lg text-center text-neutral-500 text-xs italic">
                        Input locked.
                      </div>
                    ) : (
                      <RichTextEditor
                        mode="STUDENT"
                        value={subPartAnswer}
                        onChange={(val: any) => handleUpdateSubPartText(sp.id, typeof val === 'string' ? val : (val?.html ?? ''))}
                        placeholder={`Write your answer for part ${currentQ.questionNumber || currentQIdx + 1}${sp.label}... Formatted equations and symbols supported.`}
                        minHeight="140px"
                        showCounts={true}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Navigation Controls */}
        <div className="max-w-4xl mx-auto w-full p-4 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3 bg-white">
          <button
            type="button"
            onClick={() => setCurrentQIdx(prev => Math.max(0, prev - 1))}
            disabled={currentQIdx === 0}
            className="px-4 py-2 border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-neutral-700 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous Question
          </button>

          <div className="flex items-center gap-2">
            {isHybrid && onNavigateToObjective && (
              <button
                type="button"
                onClick={onNavigateToObjective}
                className="px-3.5 py-2 border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Go to Objective Section
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setCurrentQIdx(prev => Math.min(questions.length - 1, prev + 1))}
            disabled={currentQIdx === questions.length - 1}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white rounded-xl flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
          >
            Next Question
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Right Sidebar: Candidate Instructions & Theory Question Navigator */}
      <aside className="w-full md:w-80 bg-neutral-50 border-t md:border-t-0 md:border-l border-neutral-200 p-5 flex flex-col justify-between shrink-0 space-y-6 overflow-y-auto">
        <div className="space-y-5">
          {/* Requirements Banner */}
          <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-2.5 shadow-2xs">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-800 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              Theory Requirements
            </h4>
            <div className="text-xs text-neutral-600 space-y-1">
              <div>
                Total Paper Questions: <strong>{questions.length}</strong>
              </div>
              <div>
                Required to Answer: <strong className="text-neutral-900">{totalQuestionsToAnswer}</strong>
              </div>
              <div>
                Compulsory: <strong className="text-amber-800">{compulsoryCount}</strong>
              </div>
              <div>
                Optional Choices Allowed: <strong>{maxOptionalAllowed}</strong>
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-600">Your Progress:</span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                totalAnsweredCount >= totalQuestionsToAnswer
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-indigo-50 text-indigo-800'
              }`}>
                {totalAnsweredCount} / {totalQuestionsToAnswer} Answered
              </span>
            </div>
          </div>

          {/* Question Navigator Grid */}
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              Questions Navigation Map
            </h4>
            <div className="space-y-2">
              {questions.map((q, idx) => {
                const isSelected = idx === currentQIdx;
                const answered = isQuestionAnswered(q.id);

                return (
                  <button
                    key={q.id || idx}
                    type="button"
                    onClick={() => setCurrentQIdx(idx)}
                    className={`w-full p-3 rounded-xl border text-left text-xs transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-500 text-indigo-950 font-bold'
                        : answered
                          ? 'border-emerald-300 bg-emerald-50/50 text-emerald-900'
                          : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : answered
                            ? 'bg-emerald-600 text-white'
                            : 'bg-neutral-100 text-neutral-600'
                      }`}>
                        {idx + 1}
                      </div>
                      <div>
                        <div className="font-semibold">Question {idx + 1}</div>
                        <div className="text-[10px] text-neutral-500">
                          {q.marks} Marks {q.hasSubParts ? `(${q.subParts?.length || 0} parts)` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {q.isCompulsory && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                          COMP
                        </span>
                      )}
                      {answered ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-neutral-300" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Instructions footer note */}
        <div className="text-[11px] text-neutral-500 bg-neutral-100/80 p-3 rounded-lg border border-neutral-200/60 leading-relaxed">
          <Info className="w-3.5 h-3.5 text-neutral-400 inline mr-1" />
          Responses are automatically preserved continuously during your session. You can switch questions at any time.
        </div>
      </aside>
    </div>
  );
}
