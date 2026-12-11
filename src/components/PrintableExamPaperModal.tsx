/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Printer, X, Columns, AlignLeft, Key, FileText, CheckCircle2, AlertTriangle,
  PenTool, Loader2
} from 'lucide-react';
import RichTextDisplay from './common/RichTextDisplay';
import { MockExam, TheoryConfig } from '../types';

const EMPTY_LIST: any[] = [];

interface PrintableExamMeta {
  id: string;
  title: string;
  examType: 'OBJECTIVE_ONLY' | 'THEORY_ONLY' | 'HYBRID' | 'MOCK';
  subjectName: string;
  subjectCode?: string;
  className: string;
  armName?: string;
  term?: string;
  session?: string;
  duration: number;
  passMark?: number;
  allowCalculator?: string;
  instructions?: string;
  totalObjectiveMarks: number;
  totalTheoryMarks: number;
  totalMarks: number;
  isMock?: boolean;
}

interface PrintableObjectiveQuestion {
  id: string;
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'FILL_IN_THE_BLANK' | string;
  content: string;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  correctAnswer?: string;
  explanation?: string;
  marks: number;
}

interface PrintablePaperBundle {
  exam: PrintableExamMeta;
  objectiveQuestions: PrintableObjectiveQuestion[];
  theoryConfig: TheoryConfig | null;
  canShowMarkingScheme: boolean;
}

interface PrintableExamPaperModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string | null;
  schoolSettings?: any;
  // Single scheduled exam...
  examId?: string | null;
  // ...or batch of scheduled exams (Print All / Selected)...
  examIds?: string[] | null;
  rolePrefix?: 'teacher' | 'admin';
  // ...or single Mock Practice Exam...
  mockExam?: MockExam | null;
  // ...or batch of Mock Practice Exams
  mockExams?: MockExam[] | null;
  classes?: any[];
  subjects?: any[];
  arms?: any[];
  addToast?: (message: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

function isSimpleShortText(val?: string): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  if (trimmed.length > 24) return false;
  if (/[<\n\r\$\\]/.test(trimmed)) return false;
  return true;
}

export default function PrintableExamPaperModal({
  isOpen,
  onClose,
  token,
  schoolSettings: propSchoolSettings,
  examId,
  examIds,
  rolePrefix = 'teacher',
  mockExam,
  mockExams,
  classes = EMPTY_LIST,
  subjects = EMPTY_LIST,
  arms = EMPTY_LIST,
  addToast
}: PrintableExamPaperModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [schoolInfo, setSchoolInfo] = useState<any>(propSchoolSettings || {});
  const [papers, setPapers] = useState<PrintablePaperBundle[]>([]);

  // Print customization controls (defaulting to compact space-saving, expandable 8pt–16pt)
  const [paperMode, setPaperMode] = useState<'candidate' | 'marking_scheme'>('candidate');
  const [layoutMode, setLayoutMode] = useState<'compact_2col' | 'standard_1col'>('compact_2col');
  const [fontSizePt, setFontSizePt] = useState<number>(9.5);
  const [showTheoryAnswerLines, setShowTheoryAnswerLines] = useState(false);
  const [showExplanationsInKey, setShowExplanationsInKey] = useState(false);

  const FONT_PRESETS = [
    { value: 8.5, label: '8.5pt · Ultra-Dense' },
    { value: 9.5, label: '9.5pt · Compact' },
    { value: 10.5, label: '10.5pt · Standard' },
    { value: 12, label: '12pt · Comfortable' },
    { value: 13.5, label: '13.5pt · Large' },
    { value: 15, label: '15pt · Extra Large' },
    { value: 16, label: '16pt · Accessible' }
  ];

  // Keep volatile object/array props in a ref so they never re-trigger data fetches
  const latestPropsRef = useRef({
    propSchoolSettings,
    mockExam,
    mockExams,
    examIds,
    classes,
    subjects,
    arms
  });
  latestPropsRef.current = {
    propSchoolSettings,
    mockExam,
    mockExams,
    examIds,
    classes,
    subjects,
    arms
  };

  const fetchSeqRef = useRef(0);
  const mockExamId = mockExam?.id || null;
  const examIdsKey = Array.isArray(examIds) && examIds.length > 0 ? examIds.join(',') : '';
  const mockExamsKey = Array.isArray(mockExams) && mockExams.length > 0 ? mockExams.map(m => m.id).join(',') : '';

  const buildMockBundle = (
    resolvedMock: any,
    curClasses: any[],
    curSubjects: any[],
    curArms: any[],
    curSettings: any
  ): PrintablePaperBundle => {
    const clsObj = curClasses.find(c => c.id === resolvedMock.classId);
    const subjObj = curSubjects.find(s => s.id === resolvedMock.subjectId);
    const armObj = curArms.find(a => a.id === resolvedMock.armId);

    const rawQuestions = Array.isArray(resolvedMock.questions) ? resolvedMock.questions : [];
    const qs: PrintableObjectiveQuestion[] = rawQuestions.map((q: any) => ({
      id: q.id,
      type: 'MULTIPLE_CHOICE',
      content: q.content || '',
      optionA: q.optionA,
      optionB: q.optionB,
      optionC: q.optionC,
      optionD: q.optionD,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation || '',
      marks: Number(q.marks) || 1
    }));
    const totalObjMarks = qs.reduce((s, q) => s + q.marks, 0);

    return {
      exam: {
        id: resolvedMock.id,
        title: resolvedMock.title,
        examType: 'MOCK',
        subjectName: resolvedMock.subjectName || subjObj?.name || 'Subject',
        subjectCode: subjObj?.code || '',
        className: resolvedMock.className || clsObj?.name || 'Class',
        armName: armObj?.name || (resolvedMock.armId && resolvedMock.armId !== 'ALL' ? resolvedMock.armId : 'All Streams'),
        term: curSettings?.currentTerm || '',
        session: curSettings?.currentSession || '',
        duration: Number(resolvedMock.duration) || 20,
        allowCalculator: 'scientific',
        instructions: resolvedMock.studyGroupName
          ? `Study Group Practice (${resolvedMock.studyGroupName}). Answer all questions.`
          : 'Answer all questions within the allotted time.',
        totalObjectiveMarks: totalObjMarks,
        totalTheoryMarks: 0,
        totalMarks: totalObjMarks,
        isMock: true
      },
      objectiveQuestions: qs,
      theoryConfig: null,
      canShowMarkingScheme: Boolean(resolvedMock.canEdit || resolvedMock.canReview || qs.some(q => Boolean(q.correctAnswer)))
    };
  };

  const loadPaperData = useCallback(async () => {
    if (!isOpen) return;
    const seq = ++fetchSeqRef.current;
    const {
      propSchoolSettings: curSettings,
      mockExam: curMock,
      mockExams: curMocks,
      examIds: curExamIds,
      classes: curClasses,
      subjects: curSubjects,
      arms: curArms
    } = latestPropsRef.current;

    setErrorMsg(null);
    setPapers([]);

    // 1. Batch Mock Practice Exams path
    if (Array.isArray(curMocks) && curMocks.length > 0) {
      setIsLoading(true);
      try {
        const bundles: PrintablePaperBundle[] = await Promise.all(
          curMocks.map(async (m) => {
            let resolved: any = m;
            if (token) {
              try {
                const res = await fetch(`/api/mock-exams/${m.id}`, {
                  headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) resolved = await res.json();
              } catch {
                // fallback to provided mock object
              }
            }
            return buildMockBundle(resolved, curClasses, curSubjects, curArms, curSettings);
          })
        );
        if (fetchSeqRef.current !== seq) return;
        setSchoolInfo(curSettings || {});
        setPapers(bundles);
      } catch {
        if (fetchSeqRef.current === seq) {
          setErrorMsg('Failed to prepare batch mock exam papers.');
        }
      } finally {
        if (fetchSeqRef.current === seq) {
          setIsLoading(false);
        }
      }
      return;
    }

    // 2. Single Mock Practice Exam path
    if (curMock) {
      setIsLoading(true);
      try {
        let resolvedMock: any = curMock;
        if (token) {
          const res = await fetch(`/api/mock-exams/${curMock.id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.ok) {
            resolvedMock = await res.json();
          }
        }
        if (fetchSeqRef.current !== seq) return;

        if ((!resolvedMock.questions || resolvedMock.questions.length === 0) && curMock.questions?.length) {
          resolvedMock = { ...resolvedMock, questions: curMock.questions };
        }
        setSchoolInfo(curSettings || {});
        setPapers([buildMockBundle(resolvedMock, curClasses, curSubjects, curArms, curSettings)]);
      } catch {
        if (fetchSeqRef.current === seq) {
          setErrorMsg('Failed to prepare mock exam paper.');
        }
      } finally {
        if (fetchSeqRef.current === seq) {
          setIsLoading(false);
        }
      }
      return;
    }

    // 3. Batch Scheduled Exams path
    if (Array.isArray(curExamIds) && curExamIds.length > 0) {
      if (!token) {
        setErrorMsg('Unable to load examination papers: missing session credentials.');
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        const res = await fetch(`/api/${rolePrefix}/exams/paper-preview-batch`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ examIds: curExamIds })
        });
        const data = await res.json().catch(() => ({}));
        if (fetchSeqRef.current !== seq) return;

        if (!res.ok) {
          setErrorMsg(data.error || 'Unable to load examination papers.');
          return;
        }
        const loadedPapers: PrintablePaperBundle[] = (Array.isArray(data.papers) ? data.papers : []).map((p: any) => ({
          exam: p.exam,
          objectiveQuestions: Array.isArray(p.objectiveQuestions) ? p.objectiveQuestions : [],
          theoryConfig: p.theoryConfig || null,
          canShowMarkingScheme: true
        }));
        setSchoolInfo(data.schoolSettings || curSettings || {});
        setPapers(loadedPapers);
      } catch {
        if (fetchSeqRef.current === seq) {
          setErrorMsg('Network error loading printable examination papers.');
        }
      } finally {
        if (fetchSeqRef.current === seq) {
          setIsLoading(false);
        }
      }
      return;
    }

    // 4. Single Scheduled CBT Exam path (Objective, Theory, Hybrid)
    if (!examId || !token) {
      setErrorMsg('Unable to load examination paper: missing exam or session credentials.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`/api/${rolePrefix}/exams/${examId}/paper-preview`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json().catch(() => ({}));
      if (fetchSeqRef.current !== seq) return;

      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to load exam paper preview.');
        return;
      }
      setSchoolInfo(data.schoolSettings || curSettings || {});
      if (data.exam) {
        setPapers([
          {
            exam: data.exam,
            objectiveQuestions: Array.isArray(data.objectiveQuestions) ? data.objectiveQuestions : [],
            theoryConfig: data.theoryConfig || null,
            canShowMarkingScheme: true
          }
        ]);
      } else {
        setPapers([]);
      }
    } catch {
      if (fetchSeqRef.current === seq) {
        setErrorMsg('Network error loading printable question paper.');
      }
    } finally {
      if (fetchSeqRef.current === seq) {
        setIsLoading(false);
      }
    }
  }, [isOpen, examId, examIdsKey, mockExamId, mockExamsKey, rolePrefix, token]);

  useEffect(() => {
    if (isOpen) {
      setPaperMode('candidate');
      loadPaperData();
    } else {
      fetchSeqRef.current += 1;
      setIsLoading(false);
    }
  }, [isOpen, loadPaperData]);

  // Automatically pick single-column if every paper in the view is Theory-Only
  useEffect(() => {
    if (papers.length === 0) return;
    const allTheoryOnly = papers.every(p => p.exam.examType === 'THEORY_ONLY');
    setLayoutMode(allTheoryOnly ? 'standard_1col' : 'compact_2col');
  }, [papers]);

  if (!isOpen) return null;

  const isBatch = papers.length > 1;
  const anyHasObjective = papers.some(p => p.objectiveQuestions.length > 0 && p.exam.examType !== 'THEORY_ONLY');
  const anyHasTheory = papers.some(p => (p.theoryConfig?.questions?.length || 0) > 0 && p.exam.examType !== 'OBJECTIVE_ONLY');
  const canShowAnyMarkingScheme = papers.some(p => p.canShowMarkingScheme);

  const schoolName = schoolInfo?.schoolName || 'School Examination Center';
  const schoolAddress = schoolInfo?.address || schoolInfo?.schoolAddress || '';
  const schoolLogo = schoolInfo?.schoolLogo || '';

  const handlePrint = () => {
    if (isLoading || papers.length === 0) {
      if (addToast) addToast('Paper is still loading, please wait.', 'warning');
      return;
    }
    window.print();
  };

  const scrollToPaper = (paperIdx: number) => {
    const el = document.getElementById(`printable-paper-sheet-${paperIdx}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return createPortal(
    <div className="exam-paper-portal">
      <style>{`
        @media screen {
          .exam-paper-portal {
            position: fixed;
            inset: 0;
            z-index: 99990;
            background: rgba(15, 23, 42, 0.82);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
            display: flex;
            flex-direction: column;
            overflow: hidden;
          }
          .exam-paper-scroll {
            flex: 1 1 0%;
            overflow-y: auto;
            background: rgba(226, 232, 240, 0.85);
            padding: 1rem 1.25rem;
            display: flex;
            justify-content: center;
            align-items: flex-start;
          }
          .exam-paper-stack {
            width: 100%;
            max-width: 210mm;
            display: flex;
            flex-direction: column;
            gap: 1.5rem;
            align-items: center;
          }
          .exam-paper-sheet {
            width: 100%;
            max-width: 210mm;
            min-height: 297mm;
            padding: 8mm 9mm;
            background: #ffffff;
            color: #020617;
            box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
            border: 1px solid #cbd5e1;
            box-sizing: border-box;
          }
        }
        .exam-paper-sheet {
          box-sizing: border-box;
          overflow-wrap: break-word;
          word-wrap: break-word;
        }
        .exam-paper-sheet .prose,
        .exam-paper-sheet .cbt-markdown {
          font-size: inherit !important;
          line-height: inherit !important;
          color: inherit !important;
          max-width: 100% !important;
          overflow-wrap: anywhere;
          word-break: break-word;
        }
        .exam-paper-sheet .cbt-markdown p,
        .exam-paper-sheet .prose p {
          margin-top: 0 !important;
          margin-bottom: 2px !important;
          line-height: inherit !important;
        }
        .exam-paper-sheet .cbt-markdown p:last-child,
        .exam-paper-sheet .prose p:last-child {
          margin-bottom: 0 !important;
        }
        .exam-paper-sheet span.cbt-markdown p,
        .exam-paper-sheet span.prose p {
          display: inline !important;
          margin: 0 !important;
        }
        .exam-paper-sheet .cbt-markdown ul,
        .exam-paper-sheet .cbt-markdown ol,
        .exam-paper-sheet .prose ul,
        .exam-paper-sheet .prose ol {
          margin-top: 2px !important;
          margin-bottom: 3px !important;
          padding-left: 1.15rem !important;
        }
        .exam-paper-sheet .cbt-markdown table,
        .exam-paper-sheet .prose table {
          margin: 4px 0 !important;
          font-size: 0.88em !important;
          max-width: 100% !important;
          width: 100% !important;
        }
        .exam-paper-sheet .katex-display {
          max-width: 100%;
          overflow-x: auto;
        }
        .exam-paper-sheet img {
          max-width: 100%;
          max-height: 120px;
          width: auto;
          height: auto;
          object-fit: contain;
          margin: 3px 0;
        }
        .exam-obj-2col {
          column-count: 2;
          column-gap: 5mm;
          column-rule: 0.5pt solid #cbd5e1;
          column-fill: balance;
        }
        .exam-q-item {
          display: block;
          break-inside: avoid;
          page-break-inside: avoid;
          -webkit-column-break-inside: avoid;
        }
        .exam-q-row {
          position: relative;
          display: block;
          padding-left: 2.15em;
          min-width: 0;
        }
        .exam-q-num {
          position: absolute;
          left: 0;
          top: 0;
          width: 2em;
          text-align: left;
          line-height: inherit;
        }
        .exam-q-stem {
          display: block;
          min-width: 0;
          max-width: 100%;
          overflow-wrap: anywhere;
          word-break: break-word;
        }
        .exam-section-head {
          break-after: avoid;
          page-break-after: avoid;
        }
        @media print {
          @page {
            size: A4 portrait;
            margin: 7mm 8mm;
          }
          html, body {
            background: #ffffff !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            min-width: 0 !important;
            max-width: none !important;
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #root {
            display: none !important;
          }
          .no-print {
            display: none !important;
          }
          .exam-paper-portal {
            position: static !important;
            inset: auto !important;
            z-index: auto !important;
            display: block !important;
            background: #ffffff !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
            filter: none !important;
            transform: none !important;
            overflow: visible !important;
            width: 100% !important;
            max-width: none !important;
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .exam-paper-scroll {
            position: static !important;
            display: block !important;
            flex: none !important;
            overflow: visible !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
            width: 100% !important;
            height: auto !important;
            max-height: none !important;
          }
          .exam-paper-stack {
            display: block !important;
            gap: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .exam-paper-sheet {
            display: block !important;
            box-shadow: none !important;
            border: none !important;
            margin: 0 !important;
            padding: 0 !important;
            max-width: none !important;
            width: 100% !important;
            min-height: 0 !important;
            background: #ffffff !important;
            box-sizing: border-box !important;
          }
          .exam-paper-sheet:not(:last-child) {
            break-after: page !important;
            page-break-after: always !important;
          }
          .exam-paper-sheet pre {
            white-space: pre-wrap !important;
            word-break: break-word !important;
            overflow: visible !important;
          }
          .exam-paper-sheet header,
          .exam-paper-sheet footer {
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>

      {/* Top Toolbar (Screen-Only) */}
      <div className="no-print bg-white border-b border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <FileText size={16} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 truncate">
              {isBatch
                ? `Batch Print Packet · ${papers.length} Examination Papers`
                : `Printable Question Paper · ${papers[0]?.exam.title || 'Loading...'}`}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              Compact A4 print layout · Supports Objective, Theory, Hybrid & Mock Practice Exams
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Paper Jump Selector when viewing multiple papers */}
          {isBatch && (
            <select
              onChange={(e) => {
                const idx = Number(e.target.value);
                if (!Number.isNaN(idx)) scrollToPaper(idx);
              }}
              defaultValue="0"
              className="max-w-[210px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer outline-none"
              title="Jump to an examination paper in this batch"
            >
              {papers.map((p, i) => (
                <option key={p.exam.id || i} value={i}>
                  {i + 1}. {p.exam.subjectName} — {p.exam.className}
                </option>
              ))}
            </select>
          )}

          {/* Paper Type Switch: Candidate vs Marking Scheme */}
          {canShowAnyMarkingScheme && (
            <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPaperMode('candidate')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  paperMode === 'candidate' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Candidate Paper
              </button>
              <button
                type="button"
                onClick={() => setPaperMode('marking_scheme')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors flex items-center gap-1 ${
                  paperMode === 'marking_scheme' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Key size={12} />
                <span>Marking Scheme</span>
              </button>
            </div>
          )}

          {/* Space-Saving Column Layout */}
          {anyHasObjective && (
            <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setLayoutMode('compact_2col')}
                className={`px-2.5 py-1 rounded-md cursor-pointer flex items-center gap-1 ${
                  layoutMode === 'compact_2col' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                }`}
                title="2-Column layout saves ~45% paper"
              >
                <Columns size={12} />
                <span>2-Col Compact</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('standard_1col')}
                className={`px-2.5 py-1 rounded-md cursor-pointer flex items-center gap-1 ${
                  layoutMode === 'standard_1col' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                <AlignLeft size={12} />
                <span>1-Col</span>
              </button>
            </div>
          )}

          {/* Expandable Font Size Control (8pt – 16pt) */}
          <div
            className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs font-semibold"
            title="Adjust question paper font size (8pt to 16pt)"
          >
            <button
              type="button"
              onClick={() => setFontSizePt(prev => Math.max(8, Number((prev - 0.5).toFixed(1))))}
              disabled={fontSizePt <= 8}
              className="px-2 py-1 rounded-md text-slate-700 hover:bg-white hover:text-slate-900 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Decrease paper font size"
              title="Smaller text (-0.5pt)"
            >
              A-
            </button>
            <select
              value={FONT_PRESETS.some(p => p.value === fontSizePt) ? String(fontSizePt) : 'custom'}
              onChange={(e) => {
                const parsed = parseFloat(e.target.value);
                if (!Number.isNaN(parsed)) setFontSizePt(parsed);
              }}
              className="px-1.5 py-1 bg-white rounded-md border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer outline-none tabular-nums"
              aria-label="Select question paper font size"
            >
              {!FONT_PRESETS.some(p => p.value === fontSizePt) && (
                <option value="custom">{fontSizePt}pt · Custom</option>
              )}
              {FONT_PRESETS.map(p => (
                <option key={p.value} value={String(p.value)}>
                  {p.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setFontSizePt(prev => Math.min(16, Number((prev + 0.5).toFixed(1))))}
              disabled={fontSizePt >= 16}
              className="px-2 py-1 rounded-md text-slate-700 hover:bg-white hover:text-slate-900 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              aria-label="Increase paper font size"
              title="Larger text (+0.5pt)"
            >
              A+
            </button>
          </div>

          {anyHasTheory && paperMode === 'candidate' && (
            <button
              type="button"
              onClick={() => setShowTheoryAnswerLines(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                showTheoryAnswerLines
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {showTheoryAnswerLines ? 'Answer Lines: ON' : 'Answer Lines: OFF'}
            </button>
          )}

          {paperMode === 'marking_scheme' && anyHasObjective && (
            <button
              type="button"
              onClick={() => setShowExplanationsInKey(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                showExplanationsInKey
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {showExplanationsInKey ? 'Rationales: Shown' : 'Rationales: Hidden'}
            </button>
          )}

          <button
            type="button"
            onClick={handlePrint}
            disabled={isLoading || papers.length === 0}
            className="px-4 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
          >
            <Printer size={14} />
            <span>{isBatch ? `Print All (${papers.length}) / PDF` : 'Print / Save PDF'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            aria-label="Close print preview"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Scrollable Preview Sheet Area */}
      <div className="exam-paper-scroll">
        {isLoading ? (
          <div className="bg-white rounded-xl p-12 shadow-md flex flex-col items-center justify-center gap-3 self-center">
            <Loader2 size={28} className="text-blue-600 animate-spin" />
            <p className="text-xs font-semibold text-slate-600">
              {examIdsKey || mockExamsKey
                ? 'Formatting batch examination papers...'
                : 'Formatting printable examination paper...'}
            </p>
          </div>
        ) : errorMsg ? (
          <div className="bg-white rounded-xl p-10 shadow-md max-w-md text-center space-y-3 self-center">
            <AlertTriangle size={30} className="text-red-500 mx-auto" />
            <p className="text-sm font-bold text-slate-900">{errorMsg}</p>
            <button
              type="button"
              onClick={loadPaperData}
              className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : papers.length === 0 ? (
          <div className="bg-white rounded-xl p-10 shadow-md max-w-md text-center space-y-2 self-center">
            <FileText size={28} className="text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-900">No examination papers found to print.</p>
          </div>
        ) : (
          <div className="exam-paper-stack">
            {papers.map((bundle, paperIdx) => {
              const examMeta = bundle.exam;
              const objectiveQuestions = bundle.objectiveQuestions;
              const theoryConfig = bundle.theoryConfig;
              const canShowScheme = bundle.canShowMarkingScheme;

              const hasObjective = objectiveQuestions.length > 0 && examMeta.examType !== 'THEORY_ONLY';
              const theoryQuestions = theoryConfig?.questions || [];
              const hasTheory = theoryQuestions.length > 0 && examMeta.examType !== 'OBJECTIVE_ONLY';

              const sessionText = examMeta.session || schoolInfo?.currentSession || '—';
              const termText = examMeta.term || schoolInfo?.currentTerm || '—';

              return (
                <div
                  key={examMeta.id || paperIdx}
                  id={`printable-paper-sheet-${paperIdx}`}
                  style={{
                    fontSize: `${fontSizePt}pt`,
                    lineHeight: fontSizePt >= 12.5 ? 1.45 : fontSizePt >= 10.5 ? 1.38 : 1.32
                  }}
                  className="exam-paper-sheet"
                >
                  {/* COMPACT SCHOOL & EXAM HEADER (Scales cleanly with chosen paper font size) */}
                  <header className="border-b-2 border-slate-900 pb-2 mb-2.5">
                    <div className="flex items-center justify-between gap-3">
                      {/* School Logo */}
                      {schoolLogo ? (
                        <img
                          src={schoolLogo}
                          alt="School Logo"
                          className="w-12 h-12 object-contain shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-md border-2 border-slate-900 flex items-center justify-center font-black text-sm text-slate-900 shrink-0">
                          {schoolName
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((w: string) => w[0])
                            .join('')
                            .toUpperCase() || 'CBT'}
                        </div>
                      )}

                      {/* Center School & Exam Title */}
                      <div className="flex-1 text-center min-w-0">
                        <h1 className="text-[1.4em] font-black uppercase tracking-tight text-slate-950 leading-tight">
                          {schoolName}
                        </h1>
                        {schoolAddress && (
                          <p className="text-[0.84em] font-medium text-slate-600 leading-tight break-words">
                            {schoolAddress}
                          </p>
                        )}
                        <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
                          <span className="text-[1.05em] font-extrabold uppercase text-slate-950">
                            {examMeta.title}
                          </span>
                          <span className="px-1.5 py-0.5 border border-slate-900 text-[0.78em] font-extrabold uppercase tracking-wider">
                            {paperMode === 'marking_scheme' && canShowScheme
                              ? 'MARKING SCHEME'
                              : examMeta.examType === 'HYBRID'
                              ? 'OBJ & THEORY'
                              : examMeta.examType === 'THEORY_ONLY'
                              ? 'THEORY'
                              : examMeta.isMock
                              ? 'PRACTICE PAPER'
                              : 'OBJECTIVE'}
                          </span>
                        </div>
                      </div>

                      {/* Right Compact Session/Term Block */}
                      <div className="text-right text-[0.84em] leading-tight shrink-0 border-l border-slate-300 pl-3">
                        <div>
                          <span className="font-bold text-slate-500 uppercase">Session: </span>
                          <span className="font-bold text-slate-950">{sessionText}</span>
                        </div>
                        <div className="mt-0.5">
                          <span className="font-bold text-slate-500 uppercase">Term: </span>
                          <span className="font-bold text-slate-950">{termText}</span>
                        </div>
                        <div className="mt-0.5">
                          <span className="font-bold text-slate-500 uppercase">Time: </span>
                          <span className="font-bold text-slate-950 font-mono">{examMeta.duration} Mins</span>
                        </div>
                      </div>
                    </div>

                    {/* Full-Width Responsive Metadata Bar (never clips subject or class) */}
                    <div className="mt-2 pt-1.5 border-t border-slate-300 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[0.84em] leading-tight">
                      <div className="min-w-0">
                        <span className="font-bold text-slate-500 uppercase">Subject: </span>
                        <span className="font-extrabold text-slate-950 break-words">
                          {examMeta.subjectName}
                          {examMeta.subjectCode ? ` (${examMeta.subjectCode})` : ''}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-slate-500 uppercase">Class: </span>
                        <span className="font-extrabold text-slate-950 break-words">
                          {examMeta.className}
                          {examMeta.armName && examMeta.armName !== 'All Streams' ? ` · ${examMeta.armName}` : ''}
                        </span>
                      </div>
                      <div className="shrink-0">
                        <span className="font-bold text-slate-500 uppercase">Total Marks: </span>
                        <span className="font-extrabold text-slate-950 font-mono">{examMeta.totalMarks}</span>
                      </div>
                      <div className="shrink-0">
                        <span className="font-bold text-slate-500 uppercase">Questions: </span>
                        <span className="font-extrabold text-slate-950 font-mono">
                          {objectiveQuestions.length + theoryQuestions.length}
                        </span>
                      </div>
                    </div>

                    {/* Compact Candidate Write-In Strip (Elastic CSS lines fit A4 at every font size) */}
                    {paperMode === 'candidate' && (
                      <div className="mt-1.5 pt-1.5 border-t border-dashed border-slate-400 grid grid-cols-12 gap-x-3 gap-y-1.5 text-[0.84em] font-semibold text-slate-800">
                        <div className="col-span-5 flex items-end gap-1 min-w-0">
                          <span className="shrink-0">Name:</span>
                          <span className="flex-1 border-b border-slate-700 min-w-[20px] h-[0.95em]" />
                        </div>
                        <div className="col-span-3 flex items-end gap-1 min-w-0">
                          <span className="shrink-0">Adm No:</span>
                          <span className="flex-1 border-b border-slate-700 min-w-[16px] h-[0.95em]" />
                        </div>
                        <div className="col-span-2 flex items-end gap-1 min-w-0">
                          <span className="shrink-0">Arm:</span>
                          <span className="flex-1 border-b border-slate-700 min-w-[12px] h-[0.95em]" />
                        </div>
                        <div className="col-span-2 flex items-end gap-1 min-w-0">
                          <span className="shrink-0">Date:</span>
                          <span className="flex-1 border-b border-slate-700 min-w-[12px] h-[0.95em]" />
                        </div>
                      </div>
                    )}

                    {/* Compact General Instructions Line */}
                    {(examMeta.instructions || (examMeta.allowCalculator && examMeta.allowCalculator !== 'none')) && (
                      <div className="mt-1.5 px-2 py-1 bg-slate-50 border border-slate-200 text-[0.85em] text-slate-800 leading-snug">
                        <span className="font-extrabold uppercase text-slate-900">Instructions: </span>
                        <span>{examMeta.instructions || 'Answer all questions carefully.'}</span>
                        {examMeta.allowCalculator && examMeta.allowCalculator !== 'none' && (
                          <span className="ml-2 font-bold">
                            ({examMeta.allowCalculator === 'scientific' ? 'Scientific' : 'Standard'} calculator allowed)
                          </span>
                        )}
                      </div>
                    )}
                  </header>

                  {/* SECTION A: OBJECTIVE QUESTIONS */}
                  {hasObjective && (
                    <section className="mb-3">
                      <div className="exam-section-head flex items-center justify-between border-b border-slate-800 pb-0.5 mb-2">
                        <h2 className="text-[1em] font-black uppercase tracking-wide text-slate-950">
                          {hasTheory ? 'Section A: Objective Questions' : 'Objective Questions'}
                        </h2>
                        <span className="text-[0.84em] font-bold text-slate-700 font-mono">
                          {objectiveQuestions.length} Items · {examMeta.totalObjectiveMarks} Marks
                        </span>
                      </div>

                      <div className={layoutMode === 'compact_2col' ? 'exam-obj-2col' : 'space-y-2.5'}>
                        {objectiveQuestions.map((q, idx) => {
                          const opts = [
                            { key: 'A', val: q.optionA },
                            { key: 'B', val: q.optionB },
                            { key: 'C', val: q.optionC },
                            { key: 'D', val: q.optionD }
                          ].filter(o => o.val !== undefined && o.val !== null && String(o.val).trim() !== '');

                          const allow2x2ForSize = layoutMode === 'standard_1col' || fontSizePt <= 12.5;
                          const canInline2x2 =
                            allow2x2ForSize &&
                            q.type === 'MULTIPLE_CHOICE' &&
                            opts.length > 0 &&
                            opts.every(o => isSimpleShortText(o.val));
                          const canInline4 =
                            fontSizePt <= 11 &&
                            canInline2x2 &&
                            opts.every(o => String(o.val).trim().length <= 10);

                          return (
                            <div key={q.id || idx} className="exam-q-item mb-2.5 pb-1">
                              <div className="exam-q-row">
                                <span className="exam-q-num font-black text-slate-950 font-mono">
                                  {idx + 1}.
                                </span>
                                <div className="exam-q-stem">
                                  <RichTextDisplay content={q.content} />

                                  {/* MCQ Options */}
                                  {q.type === 'MULTIPLE_CHOICE' && opts.length > 0 && (
                                    <div
                                      className={
                                        canInline4
                                          ? 'mt-0.5 grid grid-cols-4 gap-x-2 gap-y-0.5 text-[0.92em]'
                                          : canInline2x2
                                          ? 'mt-0.5 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[0.92em]'
                                          : 'mt-0.5 space-y-0.5 text-[0.92em]'
                                      }
                                    >
                                      {opts.map(o => {
                                        const isKey =
                                          paperMode === 'marking_scheme' &&
                                          canShowScheme &&
                                          String(q.correctAnswer).trim().toUpperCase() === o.key;
                                        return (
                                          <div
                                            key={o.key}
                                            className={`flex items-start gap-1 min-w-0 ${
                                              isKey ? 'font-black underline text-emerald-800' : 'text-slate-800'
                                            }`}
                                          >
                                            <span className="font-bold shrink-0">({o.key})</span>
                                            <span className="min-w-0 break-words">
                                              <RichTextDisplay content={o.val} inline />
                                            </span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {/* TRUE / FALSE */}
                                  {q.type === 'TRUE_FALSE' && (
                                    <div className="mt-0.5 flex flex-wrap items-center gap-5 text-[0.92em] text-slate-800">
                                      {['TRUE', 'FALSE'].map(tf => {
                                        const isKey =
                                          paperMode === 'marking_scheme' &&
                                          canShowScheme &&
                                          String(q.correctAnswer).trim().toUpperCase() === tf;
                                        return (
                                          <span
                                            key={tf}
                                            className={isKey ? 'font-black underline text-emerald-800' : ''}
                                          >
                                            [ &nbsp; ] {tf === 'TRUE' ? 'True' : 'False'}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {/* FILL IN THE BLANK */}
                                  {q.type === 'FILL_IN_THE_BLANK' && (
                                    <div className="mt-0.5 text-[0.92em] text-slate-800">
                                      {paperMode === 'marking_scheme' && canShowScheme ? (
                                        <span className="font-bold text-emerald-800">
                                          Ans: <span className="underline">{q.correctAnswer}</span>
                                        </span>
                                      ) : (
                                        <div className="flex items-end gap-1.5 max-w-[240px]">
                                          <span className="shrink-0">Ans:</span>
                                          <span className="flex-1 border-b border-slate-700 min-w-[40px] h-[0.95em]" />
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* Marking Scheme Answer & Optional Rationale */}
                                  {paperMode === 'marking_scheme' && canShowScheme && (
                                    <div className="mt-0.5 text-[0.84em] text-emerald-900 bg-emerald-50/70 px-1.5 py-0.5 border-l-2 border-emerald-600">
                                      <span className="font-extrabold">Key: {q.correctAnswer}</span>
                                      <span className="text-slate-500 ml-1.5 font-mono">({q.marks} mk)</span>
                                      {showExplanationsInKey && q.explanation && (
                                        <div className="text-[0.92em] text-slate-700 mt-0.5">
                                          <RichTextDisplay content={q.explanation} inline />
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* SECTION B: THEORY / ESSAY QUESTIONS */}
                  {hasTheory && (
                    <section className={hasObjective ? 'mt-3 pt-2 border-t-2 border-slate-900' : 'mt-1'}>
                      <div className="exam-section-head flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-1 mb-2">
                        <div>
                          <h2 className="text-[1em] font-black uppercase tracking-wide text-slate-950 flex items-center gap-1.5">
                            <PenTool size={12} className="print:hidden" />
                            <span>{hasObjective ? 'Section B: Theory & Essay' : 'Theory & Structured Questions'}</span>
                          </h2>
                          {theoryConfig?.instructions && (
                            <p className="text-[0.85em] font-semibold italic text-slate-700">
                              {theoryConfig.instructions}
                            </p>
                          )}
                        </div>
                        <span className="text-[0.84em] font-bold text-slate-800 font-mono">
                          Answer {theoryConfig?.totalQuestionsToAnswer || theoryConfig?.requiredQuestionsCount || theoryQuestions.length} of {theoryQuestions.length} · {examMeta.totalTheoryMarks} Marks
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {theoryQuestions.map((tq, idx) => {
                          const subParts = tq.subParts || tq.subQuestions || [];
                          const hasSubs = subParts.length > 0;
                          const qNum = tq.questionNumber || idx + 1;
                          const tqMarks = Number(tq.marks) > 0
                            ? Number(tq.marks)
                            : subParts.reduce((s, sp) => s + (Number(sp.marks) || 0), 0);

                          return (
                            <div key={tq.id || idx} className="exam-q-item border-b border-slate-200/80 pb-2 last:border-b-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-1.5 flex-1 min-w-0 exam-q-stem">
                                  <span className="font-black text-slate-950 shrink-0 font-mono">
                                    {qNum}.
                                  </span>
                                  <div className="flex-1 min-w-0">
                                    <RichTextDisplay content={tq.content} />
                                  </div>
                                </div>
                                <div className="text-[0.84em] font-bold font-mono text-slate-800 shrink-0 whitespace-nowrap">
                                  {tq.isCompulsory && (
                                    <span className="mr-1 uppercase underline">[Compulsory]</span>
                                  )}
                                  [{tqMarks} mks]
                                </div>
                              </div>

                              {/* Sub-questions (a), (b), (c) */}
                              {hasSubs && (
                                <div className="mt-1 pl-5 space-y-1">
                                  {subParts.map((sp, sIdx) => (
                                    <div key={sp.id || sIdx} className="flex items-start justify-between gap-2">
                                      <div className="flex items-start gap-1.5 flex-1 min-w-0 exam-q-stem">
                                        <span className="font-bold text-slate-900 shrink-0">
                                          ({sp.label || String.fromCharCode(97 + sIdx)})
                                        </span>
                                        <div className="flex-1 min-w-0">
                                          <RichTextDisplay content={sp.content} />
                                        </div>
                                      </div>
                                      <span className="text-[0.82em] font-bold font-mono text-slate-700 shrink-0">
                                        [{sp.marks} mks]
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Optional Answer Lines for Paper Mode */}
                              {showTheoryAnswerLines && paperMode === 'candidate' && (
                                <div className="mt-1.5 pl-5 space-y-2.5">
                                  <div className="border-b border-dotted border-slate-400 h-3.5" />
                                  <div className="border-b border-dotted border-slate-400 h-3.5" />
                                  <div className="border-b border-dotted border-slate-400 h-3.5" />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Empty State Guard */}
                  {!hasObjective && !hasTheory && (
                    <div className="py-12 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded-lg my-4">
                      No questions have been added to this examination paper yet.
                    </div>
                  )}

                  {/* Compact Quick Answer Key Summary (Marking Scheme Mode Only) */}
                  {paperMode === 'marking_scheme' && canShowScheme && hasObjective && (
                    <div className="mt-4 pt-2 border-t-2 border-slate-900 exam-q-item">
                      <div className="flex items-center gap-1.5 text-[0.9em] font-black uppercase text-slate-950 mb-1.5">
                        <CheckCircle2 size={12} />
                        <span>Quick Marking Key (Section A Objective)</span>
                      </div>
                      <div className="grid grid-cols-5 sm:grid-cols-8 gap-1 text-[0.84em] font-mono">
                        {objectiveQuestions.map((q, idx) => (
                          <div
                            key={q.id || idx}
                            className="border border-slate-300 px-1.5 py-0.5 flex items-center justify-between bg-slate-50"
                          >
                            <span className="text-slate-600">{idx + 1}.</span>
                            <span className="font-black text-slate-950">{q.correctAnswer}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Ultra-Compact Paper Footer */}
                  <footer className="mt-4 pt-1.5 border-t border-slate-300 flex flex-wrap items-center justify-between gap-2 text-[0.78em] text-slate-500 font-mono">
                    <span>{schoolName} · {examMeta.subjectName} · {examMeta.className}</span>
                    <span>{sessionText} · {termText}{isBatch ? ` · Paper ${paperIdx + 1}/${papers.length}` : ''}</span>
                  </footer>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
