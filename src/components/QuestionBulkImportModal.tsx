/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useId } from 'react';
import Papa from 'papaparse';
import { 
  Upload, FileSpreadsheet, CheckCircle2, AlertCircle, X, 
  Download, ArrowRight, Check, AlertTriangle, Layers, BookOpen, Calendar
} from 'lucide-react';
import { Subject, Class } from '../types';

interface QuestionBulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  subjects: Subject[];
  classes: Class[];
  currentSession: string;
  currentTerm: string;
  token: string | null;
  userRole: 'ADMIN' | 'TEACHER';
  teacherAssignedSubjectIds?: string[];
  addToast: (msg: string, type: 'success' | 'error' | 'info' | 'warning') => void;
}

interface ParsedQuestionRow {
  content: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: string;
  explanation: string;
  marks: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topic: string;
  term?: string;
  session?: string;
  classId?: string;
  className?: string;
  subjectId?: string;
  subjectName?: string;
  type?: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'FILL_IN_THE_BLANK';
  isValid: boolean;
  validationError?: string;
}

export default function QuestionBulkImportModal({
  isOpen,
  onClose,
  onSuccess,
  subjects,
  classes,
  currentSession,
  currentTerm,
  token,
  userRole,
  teacherAssignedSubjectIds,
  addToast
}: QuestionBulkImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneId = useId();

  // Permitted subjects
  const availableSubjects = subjects.filter(s => {
    if (userRole === 'ADMIN') return true;
    if (!teacherAssignedSubjectIds || teacherAssignedSubjectIds.length === 0) return true;
    return teacherAssignedSubjectIds.includes(s.id);
  });

  // Default dropdown selections (fallbacks if row doesn't specify)
  const [defaultSubjectId, setDefaultSubjectId] = useState<string>(
    availableSubjects[0]?.id || ''
  );
  const [defaultClassId, setDefaultClassId] = useState<string>(classes[0]?.id || '');
  const [defaultTerm, setDefaultTerm] = useState<string>(currentTerm || 'First Term');
  const [defaultSession, setDefaultSession] = useState<string>(currentSession || '2025/2026');

  // Drag and drop state
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedQuestions, setParsedQuestions] = useState<ParsedQuestionRow[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  if (!isOpen) return null;

  // Download complete pre-filled CSV template
  const handleDownloadTemplate = () => {
    const headers = [
      'content',
      'optionA',
      'optionB',
      'optionC',
      'optionD',
      'correctAnswer',
      'explanation',
      'marks',
      'difficulty',
      'topic',
      'term',
      'session',
      'className',
      'subjectName'
    ];

    const sampleClassName = classes[0]?.name || 'SS 1';
    const sampleSubjName1 = availableSubjects[0]?.name || 'Mathematics';
    const sampleSubjName2 = availableSubjects[1]?.name || availableSubjects[0]?.name || 'Biology';

    const row1 = [
      'Solve for x in the equation: 2x + 5 = 15',
      'x = 3',
      'x = 5',
      'x = 10',
      'x = 7',
      'B',
      'Subtract 5 from both sides to get 2x = 10, then divide by 2 to yield x = 5.',
      '1',
      'Easy',
      'Simple Linear Equations',
      '1st Term',
      defaultSession || '2025/2026',
      sampleClassName,
      sampleSubjName1
    ];

    const row2 = [
      'Which organelle is universally known as the powerhouse of the eukaryotic cell?',
      'Ribosome',
      'Endoplasmic Reticulum',
      'Mitochondria',
      'Golgi Apparatus',
      'C',
      'Mitochondria generate the majority of cellular adenosine triphosphate (ATP) via aerobic respiration.',
      '1',
      'Medium',
      'Cell Biology',
      '2nd Term',
      defaultSession || '2025/2026',
      sampleClassName,
      sampleSubjName2
    ];

    const escapeCsv = (str: any) => {
      const val = str === null || str === undefined ? '' : String(str);
      if (val.includes(',') || val.includes('"') || val.includes('\n') || val.includes('\r')) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    };

    const csvContent = [
      headers.join(','),
      row1.map(escapeCsv).join(','),
      row2.map(escapeCsv).join(',')
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'cbt_questions_bulk_import_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    addToast('Pre-filled CSV question template downloaded successfully!', 'info');
  };

  // Normalize column header keys
  const normalizeKey = (key: string): string => {
    const clean = key.toLowerCase().replace(/[\s_-]/g, '').trim();
    if (['content', 'question', 'questioncontent', 'stem', 'item'].includes(clean)) return 'content';
    if (['optiona', 'a', 'choicea', 'answera'].includes(clean)) return 'optionA';
    if (['optionb', 'b', 'choiceb', 'answerb'].includes(clean)) return 'optionB';
    if (['optionc', 'c', 'choicec', 'answerc'].includes(clean)) return 'optionC';
    if (['optiond', 'd', 'choiced', 'answerd'].includes(clean)) return 'optionD';
    if (['correctanswer', 'answer', 'correct', 'key', 'correctoption'].includes(clean)) return 'correctAnswer';
    if (['explanation', 'reason', 'solution', 'rationale'].includes(clean)) return 'explanation';
    if (['marks', 'mark', 'score', 'points', 'weight'].includes(clean)) return 'marks';
    if (['difficulty', 'level', 'diff'].includes(clean)) return 'difficulty';
    if (['topic', 'syllabus', 'subtopic', 'category'].includes(clean)) return 'topic';
    if (['term', 'academicterm', 'schoolterm'].includes(clean)) return 'term';
    if (['session', 'academicsession', 'schoolsession', 'year'].includes(clean)) return 'session';
    if (['classname', 'class', 'classid', 'grade'].includes(clean)) return 'className';
    if (['subjectname', 'subject', 'subjectid', 'course'].includes(clean)) return 'subjectName';
    if (['type', 'questiontype'].includes(clean)) return 'type';
    return key;
  };

  // Parse CSV File with PapaParse
  const processCsvFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv' && file.type !== 'application/vnd.ms-excel') {
      addToast('Please upload a valid .csv file format', 'error');
      return;
    }

    setSelectedFile(file);
    setIsParsing(true);
    setImportErrors([]);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header) => normalizeKey(header),
      complete: (results) => {
        setIsParsing(false);
        const rawRows = results.data as Record<string, any>[];

        if (!rawRows || rawRows.length === 0) {
          addToast('The uploaded CSV file contains no valid data rows.', 'warning');
          setParsedQuestions([]);
          return;
        }

        const questionsList: ParsedQuestionRow[] = rawRows.map((row, idx) => {
          const content = String(row.content || '').trim();
          const optionA = String(row.optionA || '').trim();
          const optionB = String(row.optionB || '').trim();
          const optionC = String(row.optionC || '').trim();
          const optionD = String(row.optionD || '').trim();
          let correctAnswer = String(row.correctAnswer || '').trim().toUpperCase();

          // Normalization of answer
          if (correctAnswer === 'OPTION A' || correctAnswer === 'OPTIONA') correctAnswer = 'A';
          if (correctAnswer === 'OPTION B' || correctAnswer === 'OPTIONB') correctAnswer = 'B';
          if (correctAnswer === 'OPTION C' || correctAnswer === 'OPTIONC') correctAnswer = 'C';
          if (correctAnswer === 'OPTION D' || correctAnswer === 'OPTIOND') correctAnswer = 'D';

          const explanation = String(row.explanation || '').trim();
          const marksNum = Number(row.marks) || 1;
          
          let diff: 'Easy' | 'Medium' | 'Hard' = 'Medium';
          const diffStr = String(row.difficulty || '').toLowerCase();
          if (diffStr.includes('easy')) diff = 'Easy';
          else if (diffStr.includes('hard')) diff = 'Hard';

          const topic = String(row.topic || '').trim();
          const term = String(row.term || '').trim() || defaultTerm;
          const session = String(row.session || '').trim() || defaultSession;
          
          // Match class by name or ID
          const rawClass = String(row.className || row.classId || '').trim();
          let matchedClassId = defaultClassId;
          if (rawClass) {
            const foundClass = classes.find(c => 
              c.name.toLowerCase() === rawClass.toLowerCase() || 
              c.id.toLowerCase() === rawClass.toLowerCase()
            );
            if (foundClass) matchedClassId = foundClass.id;
          }

          // Match subject by name or ID
          const rawSubj = String(row.subjectName || row.subjectId || '').trim();
          let matchedSubjId = defaultSubjectId;
          if (rawSubj) {
            const foundSubj = subjects.find(s => 
              s.name.toLowerCase() === rawSubj.toLowerCase() || 
              s.id.toLowerCase() === rawSubj.toLowerCase() ||
              (s.code && s.code.toLowerCase() === rawSubj.toLowerCase())
            );
            if (foundSubj) matchedSubjId = foundSubj.id;
          }

          // Validation
          let isValid = true;
          let validationError = '';

          if (!content) {
            isValid = false;
            validationError = 'Missing question stem/content';
          } else if (!correctAnswer) {
            isValid = false;
            validationError = 'Missing correct answer';
          } else if (!optionA || !optionB) {
            isValid = false;
            validationError = 'Multiple choice questions require at least Option A and Option B';
          }

          return {
            content,
            optionA,
            optionB,
            optionC,
            optionD,
            correctAnswer,
            explanation,
            marks: marksNum,
            difficulty: diff,
            topic,
            term,
            session,
            classId: matchedClassId,
            className: classes.find(c => c.id === matchedClassId)?.name || 'Class',
            subjectId: matchedSubjId,
            subjectName: subjects.find(s => s.id === matchedSubjId)?.name || 'Subject',
            type: 'MULTIPLE_CHOICE',
            isValid,
            validationError
          };
        });

        setParsedQuestions(questionsList);
        const validCount = questionsList.filter(q => q.isValid).length;
        addToast(`CSV parsed successfully! ${validCount} of ${questionsList.length} questions ready to import.`, 'info');
      },
      error: (err) => {
        setIsParsing(false);
        addToast(`CSV Parse Error: ${err.message}`, 'error');
      }
    });
  };

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      processCsvFile(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processCsvFile(e.target.files[0]);
    }
  };

  // Execute Import to Backend
  const handleCommitImport = async () => {
    const validQuestions = parsedQuestions.filter(q => q.isValid);
    if (validQuestions.length === 0) {
      addToast('No valid question rows found to import', 'warning');
      return;
    }

    if (!defaultSubjectId && !validQuestions.every(q => q.subjectId)) {
      addToast('Please select a target fallback subject for question imports', 'warning');
      return;
    }

    setIsImporting(true);
    setImportErrors([]);

    try {
      const endpoint = userRole === 'ADMIN' 
        ? '/api/admin/questions/bulk-import' 
        : '/api/teacher/questions/bulk-import';

      const payload = {
        subjectId: defaultSubjectId,
        classId: defaultClassId,
        term: defaultTerm,
        session: defaultSession,
        rows: validQuestions.map(q => ({
          content: q.content,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          marks: q.marks,
          difficulty: q.difficulty,
          topic: q.topic,
          term: q.term || defaultTerm,
          session: q.session || defaultSession,
          classId: q.classId || defaultClassId,
          subjectId: q.subjectId || defaultSubjectId,
          type: q.type || 'MULTIPLE_CHOICE'
        }))
      };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok) {
        addToast(data.message || `Successfully imported ${validQuestions.length} questions into Question Bank!`, 'success');
        onSuccess();
        onClose();
      } else {
        addToast(data.error || 'Failed to complete question bulk import', 'error');
        if (data.errors && Array.isArray(data.errors)) {
          setImportErrors(data.errors);
        }
      }
    } catch (err: any) {
      addToast(err?.message || 'Network error during bulk import', 'error');
    } finally {
      setIsImporting(false);
    }
  };

  const validCount = parsedQuestions.filter(q => q.isValid).length;
  const invalidCount = parsedQuestions.length - validCount;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        id={dropZoneId}
        className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-4xl w-full flex flex-col max-h-[90vh] overflow-hidden animate-fade-in"
      >
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#2563EB]">
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Bulk Import Objective Questions</h3>
              <p className="text-xs text-slate-500 font-medium">
                Drag and drop your prepared CSV spreadsheet or download the pre-filled template
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
              title="Download CSV Template with 2 pre-filled sample questions"
            >
              <Download size={14} />
              <span>Download Pre-filled Template (.csv)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Global Fallback & Curricular Controls */}
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen size={13} className="text-[#2563EB]" />
                Default Folder & Academic Context (Applied if not specified per row)
              </span>
              <span className="text-[10px] text-slate-400 font-medium">Per-row CSV columns override these defaults</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Target Subject</label>
                <select
                  value={defaultSubjectId}
                  onChange={(e) => setDefaultSubjectId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none cursor-pointer focus:border-[#2563EB]"
                >
                  {availableSubjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Target Class</label>
                <select
                  value={defaultClassId}
                  onChange={(e) => setDefaultClassId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none cursor-pointer focus:border-[#2563EB]"
                >
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Academic Term</label>
                <select
                  value={defaultTerm}
                  onChange={(e) => setDefaultTerm(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none cursor-pointer focus:border-[#2563EB]"
                >
                  <option value="First Term">First Term (1st Term)</option>
                  <option value="Second Term">Second Term (2nd Term)</option>
                  <option value="Third Term">Third Term (3rd Term)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Academic Session</label>
                <input
                  type="text"
                  value={defaultSession}
                  onChange={(e) => setDefaultSession(e.target.value)}
                  placeholder="e.g. 2025/2026"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>
          </div>

          {/* Drag and Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 select-none ${
              isDragOver
                ? 'border-[#2563EB] bg-blue-50/50 scale-[1.01]'
                : selectedFile
                ? 'border-emerald-300 bg-emerald-50/20 hover:bg-emerald-50/40'
                : 'border-slate-300 bg-white hover:border-[#2563EB] hover:bg-slate-50/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileInputChange}
              className="hidden"
            />

            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform ${
              isDragOver ? 'scale-110 bg-blue-100 text-[#2563EB]' : 'bg-slate-100 text-slate-500'
            }`}>
              <Upload size={28} />
            </div>

            {selectedFile ? (
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-800 flex items-center justify-center gap-2">
                  <span>{selectedFile.name}</span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full font-extrabold">
                    {(selectedFile.size / 1024).toFixed(1)} KB
                  </span>
                </p>
                <p className="text-xs text-slate-500">
                  {isParsing ? 'Parsing spreadsheet rows...' : `${parsedQuestions.length} total questions detected`}
                </p>
                <p className="text-[11px] text-[#2563EB] font-bold underline mt-1">
                  Click or drag another file here to replace
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-800">
                  Drag and drop your question bank CSV file here
                </p>
                <p className="text-xs text-slate-500">
                  or <span className="text-[#2563EB] font-bold underline">browse from your computer</span>
                </p>
                <p className="text-[10px] text-slate-400 font-medium pt-1">
                  Accepts standard comma-separated (.csv) with questions, options A-D, answers, term, session, etc.
                </p>
              </div>
            )}
          </div>

          {/* Import Server Errors List */}
          {importErrors.length > 0 && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-red-800">
                <AlertCircle size={14} className="shrink-0" />
                <span>Validation Issues Reported by Server:</span>
              </div>
              <ul className="list-disc list-inside text-[11px] text-red-700 space-y-0.5 max-h-32 overflow-y-auto pl-1">
                {importErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Parsed Live Preview Table */}
          {parsedQuestions.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Parsed Questions Preview ({parsedQuestions.length})
                  </h4>
                  <span className="text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-700 font-extrabold rounded-full border border-emerald-200">
                    {validCount} Valid
                  </span>
                  {invalidCount > 0 && (
                    <span className="text-[10px] px-2 py-0.5 bg-amber-50 text-amber-700 font-extrabold rounded-full border border-amber-200">
                      {invalidCount} Invalid (Will be skipped)
                    </span>
                  )}
                </div>

                <div className="text-[10px] text-slate-400 font-medium">
                  Review matched columns below before confirming import
                </div>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold text-[10px] uppercase tracking-wider sticky top-0 border-b border-slate-200 z-10">
                      <tr>
                        <th className="p-3 w-12 text-center">#</th>
                        <th className="p-3 w-20 text-center">Status</th>
                        <th className="p-3 min-w-[220px]">Question Stem</th>
                        <th className="p-3 min-w-[120px]">Options (A, B, C, D)</th>
                        <th className="p-3 w-20 text-center">Answer</th>
                        <th className="p-3 min-w-[100px]">Folder & Period</th>
                        <th className="p-3 w-16 text-center">Marks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {parsedQuestions.map((q, idx) => (
                        <tr 
                          key={idx} 
                          className={`hover:bg-slate-50/80 transition-colors ${
                            !q.isValid ? 'bg-amber-50/30' : ''
                          }`}
                        >
                          <td className="p-3 text-center text-slate-400 font-mono font-bold text-[11px]">
                            {idx + 1}
                          </td>
                          <td className="p-3 text-center">
                            {q.isValid ? (
                              <span className="inline-flex items-center gap-1 text-[9px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                <Check size={10} /> Valid
                              </span>
                            ) : (
                              <span 
                                title={q.validationError}
                                className="inline-flex items-center gap-1 text-[9px] font-extrabold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 cursor-help"
                              >
                                <AlertTriangle size={10} /> Error
                              </span>
                            )}
                          </td>
                          <td className="p-3">
                            <p className="font-semibold text-slate-800 line-clamp-2">{q.content}</p>
                            {q.validationError && (
                              <p className="text-[10px] text-amber-600 font-bold mt-0.5">{q.validationError}</p>
                            )}
                            {q.topic && (
                              <span className="inline-block mt-1 text-[9px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded font-medium">
                                Topic: {q.topic}
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-[11px] text-slate-600 space-y-0.5">
                            <div className="truncate max-w-[160px]"><span className="font-bold text-slate-400">A:</span> {q.optionA || '—'}</div>
                            <div className="truncate max-w-[160px]"><span className="font-bold text-slate-400">B:</span> {q.optionB || '—'}</div>
                            {q.optionC && <div className="truncate max-w-[160px]"><span className="font-bold text-slate-400">C:</span> {q.optionC}</div>}
                            {q.optionD && <div className="truncate max-w-[160px]"><span className="font-bold text-slate-400">D:</span> {q.optionD}</div>}
                          </td>
                          <td className="p-3 text-center">
                            <span className="w-6 h-6 rounded-full bg-blue-50 text-[#2563EB] font-black text-xs inline-flex items-center justify-center border border-blue-200">
                              {q.correctAnswer}
                            </span>
                          </td>
                          <td className="p-3 text-[10px] text-slate-500 space-y-0.5">
                            <div className="font-bold text-slate-700">{q.subjectName}</div>
                            <div>{q.className} • {q.term}</div>
                            <div className="text-slate-400">{q.session}</div>
                          </td>
                          <td className="p-3 text-center font-mono font-bold text-slate-700">
                            {q.marks}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-5 border-t border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-3">
            {parsedQuestions.length > 0 && (
              <span className="text-xs text-slate-500 font-medium">
                Ready to import <b className="text-slate-900">{validCount}</b> questions
              </span>
            )}

            <button
              type="button"
              disabled={validCount === 0 || isImporting}
              onClick={handleCommitImport}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
            >
              {isImporting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Importing Questions...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} />
                  <span>Import {validCount > 0 ? `${validCount} Questions` : 'Questions'} to Bank</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
