/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../store';
import { 
  Plus, Edit, Trash2, BookOpen, Layers, FileText, Download, Upload, 
  Search, CheckCircle, BarChart3, AlertCircle, HelpCircle, Eye, EyeOff, Send, Printer,
  Sparkles, Wand2, Folder, FolderOpen, ChevronRight, Home, Lock, ShieldAlert, Filter, CheckSquare, Square,
  ToggleLeft, ToggleRight, PenTool, MessageSquare, MessageCircle, Reply, CheckCheck, Clock,
  Users, Award, UserCheck, RefreshCw, Briefcase, GraduationCap, ShieldCheck, Radio
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import PrintableResultLedger from '../../components/PrintableResultLedger';
import PrintableCandidateSlips from '../../components/PrintableCandidateSlips';
import QuestionBulkImportModal from '../../components/QuestionBulkImportModal';
import TheoryExamBuilder from './TheoryExamBuilder';
import TheoryMarkingBroadsheet from './TheoryMarkingBroadsheet';
import ResultReleaseModal from '../results/ResultReleaseModal';
import AiQuestionGeneratorModal from './AiQuestionGeneratorModal';
import LiveInvigilationModal from '../exam/LiveInvigilationModal';
import PrintableExamPaperModal from '../../components/PrintableExamPaperModal';
import { ExamType, TheoryConfig } from '../../types';
import { CbtRichTextEditor } from '../../components/common/CbtRichTextEditor';
import RichTextDisplay from '../../components/common/RichTextDisplay';
import StudyGroupsChat from '../student/StudyGroupsChat';
import MockPracticeExams from '../student/MockPracticeExams';

export default function TeacherPanel() {
  const { token, user, classes, arms, subjects, addToast, schoolSettings, activeTab, setActiveTab } = useApp();
  const [isBulkImportModalOpen, setIsBulkImportModalOpen] = useState(false);
  const [releaseModalExam, setReleaseModalExam] = useState<any | null>(null);
  const [liveMonitorExam, setLiveMonitorExam] = useState<any | null>(null);
  const [printablePaperExam, setPrintablePaperExam] = useState<any | null>(null);

  useEffect(() => {
    const teacherTabs = ['exams', 'questions', 'results', 'theory-marking', 'inquiries', 'groups', 'mock-exams', 'monitors', 'profile'];
    if (!teacherTabs.includes(activeTab)) {
      setActiveTab('exams');
    }
  }, [activeTab]);

  // Core Lists
  const [exams, setExams] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [classSubjects, setClassSubjects] = useState<any[]>([]);

  // Profile Teaching Allocation Filters (Read-Only)
  const [profileSearchQuery, setProfileSearchQuery] = useState('');
  const [profileClassFilter, setProfileClassFilter] = useState('ALL');

  // Filtering / Search
  const [qSearchQuery, setQSearchQuery] = useState('');
  const [qSubjectFilter, setQSubjectFilter] = useState('ALL');
  
  // Results viewing & printing
  const [selectedResultExamId, setSelectedResultExamId] = useState('');
  const [printableResultSlip, setPrintableResultSlip] = useState<any | null>(null);
  const [printableBulkResults, setPrintableBulkResults] = useState<any[] | null>(null);
  const [printableResultLedger, setPrintableResultLedger] = useState<any | null>(null);

  // Exam Questions Curricular Filter States
  const [examQuestionFilterSession, setExamQuestionFilterSession] = useState('DEFAULT');
  const [examQuestionFilterTerm, setExamQuestionFilterTerm] = useState('DEFAULT');
  const [examQuestionFilterTopic, setExamQuestionFilterTopic] = useState('ALL');
  const [examQuestionSearch, setExamQuestionSearch] = useState('');

  // Bulk Import Session & Term States
  const [bulkSession, setBulkSession] = useState('');
  const [bulkTerm, setBulkTerm] = useState('');

  // Filter metadata based on teacher's assignments
  const isTeacher = user?.role === 'TEACHER';
  const myAssignments = assignments.filter(a => a.teacherId === user?.id || a.teacherId === user?.username);
  const mySubjectIds = Array.from(new Set(myAssignments.map(a => a.subjectId)));
  const myClassIds = Array.from(new Set(myAssignments.map(a => a.classId)));

  // If teacher has explicit assignments, scope to them; otherwise fall back to all subjects/classes (open teacher mode)
  const mySubjects = (isTeacher && myAssignments.length > 0 && mySubjectIds.length > 0) 
    ? subjects.filter(s => mySubjectIds.includes(s.id)) 
    : subjects;
  const myClasses = (isTeacher && myAssignments.length > 0 && myClassIds.length > 0) 
    ? classes.filter(c => myClassIds.includes(c.id)) 
    : classes;

  const visibleQuestions = (isTeacher && myAssignments.length > 0 && mySubjectIds.length > 0)
    ? questions.filter(q => mySubjectIds.includes(q.subjectId))
    : questions;

  // Modal forms trigger
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [examForm, setExamForm] = useState({
    id: '',
    title: '',
    subjectId: '',
    classId: '',
    armId: 'ALL',
    teacherId: 'teacher-1',
    duration: 30,
    startTime: '',
    endTime: '',
    shuffleQuestions: true,
    shuffleOptions: true,
    isPublished: false,
    enforceFullScreen: true,
    allowCalculator: 'none' as 'none' | 'normal' | 'scientific',
    passMark: 50,
    instructions: 'Please answer all questions. Fullscreen is enforced.',
    questionIds: [] as string[],
    examType: 'OBJECTIVE_ONLY' as ExamType,
    totalObjectiveMarks: 0,
    totalTheoryMarks: 0,
    theoryConfig: {
      totalTheoryMarks: 0,
      totalQuestionsToAnswer: 1,
      questions: []
    } as TheoryConfig,
    session: schoolSettings?.currentSession || '2025/2026',
    term: schoolSettings?.currentTerm || '1st Term',
    releaseResultsImmediately: false,
    allowReviewMissedAnswers: true
  });

  const [expandedViolationResultId, setExpandedViolationResultId] = useState<string | null>(null);

  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [questionForm, setQuestionForm] = useState({
    id: '',
    subjectId: '',
    classId: '',
    term: '',
    session: '',
    type: 'MULTIPLE_CHOICE' as 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'FILL_IN_THE_BLANK',
    content: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctAnswer: 'A',
    explanation: '',
    marks: 1.0,
    difficulty: 'Medium' as 'Easy' | 'Medium' | 'Hard',
    topic: ''
  });

  // Folder Navigation & Question Multi-Selection States
  const [browseSession, setBrowseSession] = useState<string | null>(null);
  const [browseTerm, setBrowseTerm] = useState<string | null>(null);
  const [browseClassId, setBrowseClassId] = useState<string | null>(null);
  const [browseSubjectId, setBrowseSubjectId] = useState<string | null>(null);
  const [selectedQIds, setSelectedQIds] = useState<string[]>([]);
  const [questionsViewMode, setQuestionsViewMode] = useState<'folder' | 'flat'>('folder');
  const [bulkMoveClassId, setBulkMoveClassId] = useState('');
  const [bulkMoveTerm, setBulkMoveTerm] = useState('');
  const [bulkMoveSession, setBulkMoveSession] = useState('');
  const [isBulkMoveOpen, setIsBulkMoveOpen] = useState(false);

  // Bulk Question State
  const [csvInputText, setCsvInputText] = useState('');
  const [bulkSubjectId, setBulkSubjectId] = useState('');
  const [importReport, setImportReport] = useState<{ success: number; failed: number; errors: string[] } | null>(null);

  // AI Question Generator State
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const handleOpenAiModal = () => {
    setIsAiModalOpen(true);
  };

  const fetchExams = async () => {
    try {
      const res = await fetch('/api/teacher/exams', { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) setExams(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchQuestions = async () => {
    try {
      const res = await fetch('/api/teacher/questions', { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) setQuestions(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchResultsAndStudents = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [resultsRes, usersRes] = await Promise.all([
        fetch('/api/teacher/results', { headers }),
        fetch('/api/teacher/students', { headers })
      ]);
      if (resultsRes.ok) setResults(await resultsRes.json());
      if (usersRes.ok) setStudents(await usersRes.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAssignments = async () => {
    try {
      const res = await fetch('/api/admin/assignments', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setAssignments(await res.json());
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchClassSubjects = async () => {
    try {
      const res = await fetch('/api/admin/class-subjects', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setClassSubjects(await res.json());
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchExams();
    fetchQuestions();
    fetchResultsAndStudents();
    fetchAssignments();
    fetchClassSubjects();
  }, [activeTab]);

  // Exam Operations
  const handleOpenExamModal = (examToEdit?: any) => {
    const defaultSession = examToEdit?.session || schoolSettings?.currentSession || '2025/2026';
    const defaultTerm = examToEdit?.term || schoolSettings?.currentTerm || 'First Term';

    setExamQuestionFilterSession(defaultSession);
    setExamQuestionFilterTerm(defaultTerm);
    setExamQuestionFilterTopic('ALL');
    setExamQuestionSearch('');

    if (examToEdit) {
      setExamForm({
        ...examToEdit,
        armId: examToEdit.armId || 'ALL',
        session: defaultSession,
        term: defaultTerm,
        examType: examToEdit.examType || 'OBJECTIVE_ONLY',
        totalObjectiveMarks: examToEdit.totalObjectiveMarks !== undefined ? Number(examToEdit.totalObjectiveMarks) : (examToEdit.questionIds?.length || 0),
        totalTheoryMarks: examToEdit.totalTheoryMarks !== undefined ? Number(examToEdit.totalTheoryMarks) : (examToEdit.theoryConfig?.totalTheoryMarks || 0),
        theoryConfig: examToEdit.theoryConfig || {
          totalTheoryMarks: 0,
          totalQuestionsToAnswer: 1,
          questions: []
        },
        releaseResultsImmediately: Boolean(examToEdit.releaseResultsImmediately),
        allowReviewMissedAnswers: examToEdit.allowReviewMissedAnswers !== false
      });
    } else {
      setExamForm({
        id: '',
        title: '',
        subjectId: mySubjects[0]?.id || subjects[0]?.id || '',
        classId: myClasses[0]?.id || classes[0]?.id || '',
        armId: 'ALL',
        teacherId: user?.id || 'teacher-1',
        duration: 45,
        startTime: new Date().toISOString().substring(0, 16),
        endTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().substring(0, 16),
        shuffleQuestions: true,
        shuffleOptions: true,
        isPublished: true,
        enforceFullScreen: true,
        allowCalculator: 'none',
        passMark: 50,
        instructions: 'Read questions carefully before selecting options.',
        questionIds: [],
        examType: 'OBJECTIVE_ONLY',
        totalObjectiveMarks: 0,
        totalTheoryMarks: 0,
        theoryConfig: {
          totalTheoryMarks: 0,
          totalQuestionsToAnswer: 1,
          questions: []
        },
        session: defaultSession,
        term: defaultTerm,
        releaseResultsImmediately: false,
        allowReviewMissedAnswers: true
      });
    }
    setIsExamModalOpen(true);
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!examForm.id;
    const url = isEdit ? `/api/teacher/exams/${examForm.id}` : '/api/teacher/exams';
    const method = isEdit ? 'PUT' : 'POST';

    const isObjectiveNeeded = examForm.examType === 'OBJECTIVE_ONLY' || examForm.examType === 'HYBRID';
    const isTheoryNeeded = examForm.examType === 'THEORY_ONLY' || examForm.examType === 'HYBRID';

    if (isObjectiveNeeded && examForm.questionIds.length === 0) {
      addToast('Please select at least one objective question from the question bank', 'warning');
      return;
    }

    if (isTheoryNeeded) {
      if (!examForm.theoryConfig || !examForm.theoryConfig.questions || examForm.theoryConfig.questions.length === 0) {
        addToast('Please add at least one theory/essay question to the theory section', 'warning');
        return;
      }
      const questionsToAnswer = Number(examForm.theoryConfig.totalQuestionsToAnswer || examForm.theoryConfig.requiredQuestionsCount || examForm.theoryConfig.questions.length || 1);
      if (questionsToAnswer <= 0) {
        addToast('Please specify a valid number of theory questions for candidates to answer', 'warning');
        return;
      }
      if (questionsToAnswer > examForm.theoryConfig.questions.length) {
        addToast(`Candidates cannot answer ${questionsToAnswer} questions when only ${examForm.theoryConfig.questions.length} are created.`, 'warning');
        return;
      }
    }

    const payload = {
      ...examForm,
      armId: examForm.armId && examForm.armId !== 'ALL' ? examForm.armId : null,
      session: schoolSettings?.currentSession || '2025/2026',
      term: schoolSettings?.currentTerm || '1st Term'
    };

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const savedExam = await res.json().catch(() => null);
        if (savedExam && savedExam.id) {
          setExams(prev => {
            const idx = prev.findIndex(x => x.id === savedExam.id);
            if (idx >= 0) {
              const updated = [...prev];
              updated[idx] = savedExam;
              return updated;
            }
            return [savedExam, ...prev];
          });
        }
        addToast(
          isEdit 
            ? 'Exam modified successfully (re-submitted for Admin approval)' 
            : 'Exam scheduled and submitted to Administrator for approval', 
          'success'
        );
        setIsExamModalOpen(false);
        fetchExams();
      } else {
        const errData = await res.json().catch(() => ({}));
        addToast(errData.error || errData.message || 'Failed to schedule exam. Please check all fields.', 'error');
      }
    } catch (e: any) {
      addToast(e?.message || 'Connection failed while scheduling exam', 'error');
    }
  };

  const handleDeleteExam = async (examId: string) => {
    try {
      const res = await fetch(`/api/teacher/exams/${examId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        addToast('Exam deleted successfully', 'info');
        setExams(prev => prev.filter(x => x.id !== examId));
        fetchExams();
      } else {
        const errData = await res.json().catch(() => ({}));
        addToast(errData.error || 'Failed to delete exam', 'error');
      }
    } catch (e: any) {
      addToast(e?.message || 'Error deleting exam', 'error');
    }
  };

  const handleTogglePublish = async (examToUpdate: any) => {
    try {
      const res = await fetch(`/api/teacher/exams/${examToUpdate.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isPublished: !examToUpdate.isPublished })
      });
      if (res.ok) {
        addToast(examToUpdate.isPublished ? 'Exam Un-published (Candidates blocked)' : 'Exam published (Open to candidates)', 'success');
        fetchExams();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleReleaseResults = (examOrId: any, _currentReleasedState?: boolean) => {
    const examObj = typeof examOrId === 'object' ? examOrId : exams.find(e => e.id === examOrId);
    if (examObj) {
      setReleaseModalExam(examObj);
    }
  };

  const handleToggleReviewAnswers = async (examId: string, currentReviewState: boolean) => {
    const actionText = currentReviewState ? 'unpublish / hide' : 'release / allow';
    if (!confirm(`Are you sure you want to ${actionText} answer review for this exam?`)) return;

    try {
      const res = await fetch(`/api/teacher/exams/${examId}/toggle-review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ allowReview: !currentReviewState })
      });
      if (res.ok) {
        addToast(`Answer reviews ${!currentReviewState ? 'released to candidates' : 'unpublished / hidden from candidates'}!`, 'success');
        fetchExams();
      } else {
        addToast('Failed to update answer review status', 'error');
      }
    } catch (e) {
      addToast('Connection error', 'error');
    }
  };

  const handleToggleIndividualResultRelease = async (resultId: string, currentReleased: boolean) => {
    try {
      const res = await fetch(`/api/teacher/results/${resultId}/toggle-release`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ resultsReleased: !currentReleased })
      });
      if (res.ok) {
        addToast(`Candidate result ${!currentReleased ? 'released' : 'unpublished & placed on-hold'}!`, 'success');
        fetchResultsAndStudents();
      } else {
        addToast('Failed to update candidate release status', 'error');
      }
    } catch (e) {
      addToast('Connection error', 'error');
    }
  };

  const handleSelectQuestionForExam = (qId: string) => {
    setExamForm(prev => {
      const exists = prev.questionIds.includes(qId);
      const updatedList = exists 
        ? prev.questionIds.filter(id => id !== qId)
        : [...prev.questionIds, qId];
      return { ...prev, questionIds: updatedList };
    });
  };

  // Question bank operations
  const handleOpenQuestionModal = (qToEdit?: any) => {
    if (qToEdit) {
      setQuestionForm({
        ...qToEdit,
        classId: qToEdit.classId || '',
        term: qToEdit.term || '',
        session: qToEdit.session || ''
      });
    } else {
      setQuestionForm({
        id: '',
        subjectId: browseSubjectId || mySubjects[0]?.id || '',
        classId: browseClassId || myClasses[0]?.id || '',
        term: browseTerm || schoolSettings?.currentTerm || 'First Term',
        session: browseSession || schoolSettings?.currentSession || '2025/2026',
        type: 'MULTIPLE_CHOICE',
        content: '',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctAnswer: 'A',
        explanation: '',
        marks: 1.0,
        difficulty: 'Medium',
        topic: ''
      });
    }
    setIsQuestionModalOpen(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!questionForm.id;
    const url = isEdit ? `/api/teacher/questions/${questionForm.id}` : '/api/teacher/questions';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(questionForm)
      });
      if (res.ok) {
        addToast(isEdit ? 'Question modified' : 'Question added to Institutional Bank', 'success');
        setIsQuestionModalOpen(false);
        fetchQuestions();
      }
    } catch (e) {
      addToast('Error', 'error');
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!confirm('Are you sure you want to permanently delete this question from the database bank? This could affect existing exams.')) return;
    try {
      const res = await fetch(`/api/teacher/questions/${qId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        addToast('Question deleted', 'info');
        fetchQuestions();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddSelectedQuestionsToExam = async (examId: string) => {
    if (selectedQIds.length === 0) return;
    const targetExam = exams.find(e => e.id === examId);
    if (!targetExam) return;
    
    const updatedQuestionIds = Array.from(new Set([...targetExam.questionIds, ...selectedQIds]));
    
    try {
      const res = await fetch(`/api/teacher/exams/${examId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ questionIds: updatedQuestionIds })
      });
      if (res.ok) {
        addToast(`Successfully linked ${selectedQIds.length} questions to Exam: "${targetExam.title}"!`, 'success');
        setSelectedQIds([]);
        fetchExams();
      } else {
        addToast('Failed to link questions to Exam', 'error');
      }
    } catch (e) {
      addToast('Error linking questions', 'error');
    }
  };

  const handleBulkDeleteQuestions = async () => {
    if (selectedQIds.length === 0) return;
    if (!confirm(`Are you sure you want to permanently delete all ${selectedQIds.length} selected questions from the institutional question bank? This action cannot be undone.`)) return;
    
    try {
      const res = await fetch('/api/teacher/questions/bulk-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ids: selectedQIds })
      });
      const data = await res.json();
      if (res.ok) {
        addToast(data.message || `Successfully deleted ${data.count || selectedQIds.length} questions from the bank.`, 'success');
        setSelectedQIds([]);
        fetchQuestions();
      } else {
        throw new Error(data.error || 'Bulk delete operation failed');
      }
    } catch (e: any) {
      addToast(e.message || 'Bulk delete failure', 'error');
    }
  };

  const handleBulkMoveQuestions = async () => {
    if (selectedQIds.length === 0) return;
    try {
      let successCount = 0;
      for (const qId of selectedQIds) {
        const existingQ = questions.find(q => q.id === qId);
        if (!existingQ) continue;
        const res = await fetch(`/api/teacher/questions/${qId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            ...existingQ,
            classId: bulkMoveClassId || existingQ.classId,
            term: bulkMoveTerm || existingQ.term,
            session: bulkMoveSession || existingQ.session
          })
        });
        if (res.ok) successCount++;
      }
      addToast(`Successfully moved ${successCount} questions to selected folder.`, 'success');
      setSelectedQIds([]);
      setIsBulkMoveOpen(false);
      fetchQuestions();
    } catch (e) {
      addToast('Error during bulk move operation', 'error');
    }
  };

  const handleToggleSelectAllFolder = () => {
    const folderQuestions = visibleQuestions.filter(q => 
      q.session === browseSession &&
      q.term === browseTerm &&
      q.classId === browseClassId &&
      q.subjectId === browseSubjectId
    );
    const folderSearchFiltered = folderQuestions.filter(q => 
      q.content.toLowerCase().includes(qSearchQuery.toLowerCase()) || 
      (q.topic && q.topic.toLowerCase().includes(qSearchQuery.toLowerCase()))
    );
    const isAllSelected = folderSearchFiltered.length > 0 && folderSearchFiltered.every(q => selectedQIds.includes(q.id));
    
    if (isAllSelected) {
      const folderIds = folderSearchFiltered.map(q => q.id);
      setSelectedQIds(prev => prev.filter(id => !folderIds.includes(id)));
    } else {
      const folderIds = folderSearchFiltered.map(q => q.id);
      setSelectedQIds(prev => Array.from(new Set([...prev, ...folderIds])));
    }
  };

  // Bulk Question CSV template download with 14 columns and 2 pre-filled sample rows
  const handleDownloadQuestionTemplate = () => {
    const headers = 'content,optionA,optionB,optionC,optionD,correctAnswer,explanation,marks,difficulty,topic,type,classId,term,session';
    const sampleClass = myClasses[0]?.id || classes[0]?.id || 'class-jss1';
    const sampleSession = schoolSettings?.currentSession || '2025/2026';
    const sampleTerm = schoolSettings?.currentTerm || 'First Term';

    const sampleRow1 = `"What is the primary function of chlorophyll in plant photosynthesis?","Trapping light energy from the sun","Absorbing water from the root system","Releasing nitrogen into the atmosphere","Synthesizing lipids in the vacuole","A","Chlorophyll pigments absorb photons to power the light-dependent reactions of photosynthesis.",2,"Easy","Plant Physiology","MULTIPLE_CHOICE","${sampleClass}","${sampleTerm}","${sampleSession}"`;
    const sampleRow2 = `"Which of the following organic compounds serves as the primary structural component of plant cell walls?","Glycogen","Cellulose","Starch","Chitin","B","Cellulose is a linear polymer of beta-glucose units that forms rigid microfibrils in the plant cell wall.",2,"Medium","Cell Biology","MULTIPLE_CHOICE","${sampleClass}","${sampleTerm}","${sampleSession}"`;

    const csvContent = `${headers}\n${sampleRow1}\n${sampleRow2}\n`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', 'cbt_question_bulk_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('Complete question CSV template downloaded with 2 pre-filled sample rows.', 'success');
  };

  // Bulk Question import parsing with Quoted Comma Safety
  const handleBulkQuestionImport = async () => {
    if (!bulkSubjectId) {
      addToast('Select target subject folder', 'warning');
      return;
    }
    if (!csvInputText.trim()) {
      addToast('Paste CSV or select template data files from computer', 'warning');
      return;
    }

    // Custom helper to parse CSV robustly
    const lines: string[] = [];
    let currentLine = '';
    let insideQuotes = false;
    for (let i = 0; i < csvInputText.length; i++) {
      const char = csvInputText[i];
      if (char === '"') {
        insideQuotes = !insideQuotes;
        currentLine += char;
      } else if (char === '\n' && !insideQuotes) {
        lines.push(currentLine);
        currentLine = '';
      } else if (char === '\r' && !insideQuotes) {
        // Skip
      } else {
        currentLine += char;
      }
    }
    if (currentLine) lines.push(currentLine);

    const filteredLines = lines.filter(l => l.trim() !== '');
    if (filteredLines.length < 2) {
      addToast('CSV is empty or missing data rows', 'warning');
      return;
    }

    const parseRow = (line: string) => {
      const result: string[] = [];
      let currentCell = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          result.push(currentCell.trim());
          currentCell = '';
        } else {
          currentCell += char;
        }
      }
      result.push(currentCell.trim());
      return result;
    };

    const headers = parseRow(filteredLines[0]);
    const rows: any[] = [];

    for (let i = 1; i < filteredLines.length; i++) {
      const cells = parseRow(filteredLines[i]);
      const row: any = {};
      headers.forEach((h, index) => {
        row[h] = cells[index] !== undefined ? cells[index] : '';
      });
      rows.push(row);
    }

    try {
      const res = await fetch('/api/teacher/questions/bulk-import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          rows, 
          subjectId: bulkSubjectId,
          session: bulkSession || schoolSettings?.currentSession || '2025/2026',
          term: bulkTerm || schoolSettings?.currentTerm || 'First Term'
        })
      });

      if (res.ok) {
        const report = await res.json();
        setImportReport(report);
        setCsvInputText('');
        addToast(`Bulk questions loaded! Success: ${report.success}`, 'success');
        fetchQuestions();
      } else {
        const err = await res.json();
        addToast(err.error || 'Failed to parse import questions', 'error');
      }
    } catch (e) {
      addToast('Import fail', 'error');
    }
  };

  // Printing trigger
  const handlePrintSlip = (r: any, exam: any, student: any) => {
    setPrintableBulkResults(null); // Clear bulk
    setPrintableResultLedger(null); // Clear ledger
    setPrintableResultSlip({
      result: r,
      exam,
      student
    });
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handlePrintBulk = (examObj: any) => {
    const examResultRecords = results.filter(r => String(r.examId) === String(examObj.id) && (r.status === 'submitted' || r.status === 'completed'));
    if (examResultRecords.length === 0) {
      addToast('No candidate responses recorded for this exam paper.', 'warning');
      return;
    }
    
    const bulkData = examResultRecords.map(r => ({
      result: r,
      exam: examObj,
      student: students.find(s => s.id === r.studentId || s.username === r.studentId || s.admissionNo === r.studentId)
    }));

    setPrintableResultSlip(null); // Clear single
    setPrintableResultLedger(null); // Clear ledger
    setPrintableBulkResults(bulkData);
    setTimeout(() => {
      window.print();
    }, 200);
  };

  const handlePrintLedger = (examObj: any) => {
    const examResultRecords = results.filter(r => String(r.examId) === String(examObj.id) && (r.status === 'submitted' || r.status === 'completed'));
    if (examResultRecords.length === 0) {
      addToast('No candidate responses recorded for this exam paper.', 'warning');
      return;
    }

    const sortedRecords = [...examResultRecords].sort((a, b) => (b.score / b.totalPossible) - (a.score / a.totalPossible));
    const scores = sortedRecords.map(r => (r.score / r.totalPossible) * 100);
    const highest = Math.max(...scores).toFixed(1);
    const lowest = Math.min(...scores).toFixed(1);
    const average = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1);
    const passCount = scores.filter(s => s >= (examObj?.passMark || 50)).length;
    const passRate = ((passCount / scores.length) * 100).toFixed(1);

    const records = sortedRecords.map((r, index) => {
      const student = students.find(s => s.id === r.studentId || s.username === r.studentId || s.admissionNo === r.studentId);
      const percentage = ((r.score / r.totalPossible) * 100).toFixed(1);
      const isPassed = Number(percentage) >= (examObj?.passMark || 50);
      return {
        result: r,
        student,
        rank: index + 1,
        percentage,
        isPassed
      };
    });

    setPrintableResultSlip(null);
    setPrintableBulkResults(null);
    setPrintableResultLedger({
      exam: examObj,
      records,
      stats: {
        total: records.length,
        passed: passCount,
        failed: records.length - passCount,
        passRate,
        average,
        highest,
        lowest
      }
    });

    setTimeout(() => {
      window.print();
    }, 200);
  };

  // Results calculation details
  const filteredQuestions = visibleQuestions.filter(q => {
    const matchesSearch = q.content.toLowerCase().includes(qSearchQuery.toLowerCase()) || 
      (q.topic && q.topic.toLowerCase().includes(qSearchQuery.toLowerCase()));
    
    if (qSubjectFilter === 'ALL') return matchesSearch;
    return matchesSearch && q.subjectId === qSubjectFilter;
  });

  // Student Inquiries & Questions
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [selectedInquiry, setSelectedInquiry] = useState<any | null>(null);
  const [teacherReplyText, setTeacherReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [inquiryFilter, setInquiryFilter] = useState<'ALL' | 'OPEN' | 'ANSWERED'>('ALL');

  const fetchInquiries = async () => {
    try {
      const res = await fetch('/api/teacher/inquiries', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setInquiries(Array.isArray(data) ? data : []);
      }
    } catch {
      // non-fatal
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, [token]);

  const handleSendInquiryReply = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedInquiry || !teacherReplyText.trim()) {
      addToast('Please enter your response before sending', 'error');
      return;
    }
    setIsSubmittingReply(true);
    try {
      const res = await fetch(`/api/teacher/inquiries/${selectedInquiry.id}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          teacherReply: teacherReplyText,
          status: 'ANSWERED'
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setInquiries(prev => prev.map(i => i.id === updated.id ? updated : i));
        setSelectedInquiry(updated);
        addToast('Response sent to student successfully', 'success');
      } else {
        const err = await res.json();
        addToast(err.error || 'Failed to send response', 'error');
      }
    } catch {
      addToast('Network error sending response', 'error');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  // Class Monitors for Teacher's Classes
  const [teacherClassMonitors, setTeacherClassMonitors] = useState<any[]>([]);
  const [isTeacherMonitorsLoading, setIsTeacherMonitorsLoading] = useState(false);
  const [isTeacherAppointModalOpen, setIsTeacherAppointModalOpen] = useState(false);
  const [appointClassId, setAppointClassId] = useState('');
  const [appointStudentId, setAppointStudentId] = useState('');
  const [isAppointingMonitor, setIsAppointingMonitor] = useState(false);

  const fetchTeacherMonitors = async () => {
    if (!token) return;
    try {
      setIsTeacherMonitorsLoading(true);
      const res = await fetch('/api/admin/class-monitors', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setTeacherClassMonitors(data);
      }
    } catch {
      // ignore
    } finally {
      setIsTeacherMonitorsLoading(false);
    }
  };

  const handleTeacherAppointMonitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appointClassId || !appointStudentId) {
      addToast('Select class and student', 'warning');
      return;
    }
    try {
      setIsAppointingMonitor(true);
      const res = await fetch('/api/admin/class-monitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ classId: appointClassId, studentId: appointStudentId })
      });
      if (res.ok) {
        addToast('Class monitor appointed successfully with automatic channel admin status!', 'success');
        setIsTeacherAppointModalOpen(false);
        setAppointClassId('');
        setAppointStudentId('');
        fetchTeacherMonitors();
      } else {
        const err = await res.json().catch(() => ({}));
        addToast(err.error || 'Failed to appoint monitor', 'error');
      }
    } catch {
      addToast('Error appointing monitor', 'error');
    } finally {
      setIsAppointingMonitor(false);
    }
  };

  const handleTeacherRevokeMonitor = async (id: string) => {
    if (!confirm('Are you sure you want to revoke this student\'s class monitor role?')) return;
    try {
      const res = await fetch(`/api/admin/class-monitors/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        addToast('Class monitor revoked successfully', 'info');
        fetchTeacherMonitors();
      }
    } catch {
      addToast('Error revoking monitor', 'error');
    }
  };

  useEffect(() => {
    if (activeTab === 'monitors') {
      fetchTeacherMonitors();
      fetchResultsAndStudents();
    }
  }, [activeTab]);

  const teacherOfferedSubjects = assignments
    .filter(a => a.teacherId === user?.id || a.teacherId === user?.username)
    .map(a => ({
      subjectId: a.subjectId,
      subjectName: a.subjectName,
      subjectCode: a.subjectCode || '',
      classId: a.classId,
      className: a.className || classes.find(c => c.id === a.classId)?.name || ''
    }));

  const sidebarItems = [
    { id: 'exams', label: 'Manage Exams', icon: <Layers /> },
    { id: 'questions', label: 'Questions Bank', icon: <BookOpen /> },
    { id: 'results', label: 'Performance & Results', icon: <BarChart3 /> },
    { id: 'theory-marking', label: 'Theory Marking Broadsheet', icon: <PenTool /> },
    { id: 'inquiries', label: 'Student Inquiries & Questions', icon: <MessageSquare /> },
    { id: 'groups', label: 'Class & Study Groups', icon: <Users /> },
    { id: 'mock-exams', label: 'Mock Practice Exams', icon: <Award /> },
    { id: 'monitors', label: 'Class Monitors', icon: <UserCheck /> },
    { id: 'profile', label: 'Teaching Profile & Allocations', icon: <Briefcase /> }
  ];

  return (
    <DashboardLayout sidebarItems={sidebarItems} activeTab={activeTab} onTabChange={setActiveTab}>
      
      {/* Tab: EXAMS MANAGER */}
      {activeTab === 'exams' && (
        <div className="p-8 space-y-8 max-w-6xl no-print">
          <div className="flex justify-between items-end">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Configure Examination Papers</h2>
              <p className="text-xs text-slate-500 font-medium">Create exam criteria, shuffle options, set duration, and link questions</p>
            </div>
            <button
              onClick={() => handleOpenExamModal()}
              className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl shadow-sm transition-all cursor-pointer"
            >
              <Plus size={14} /> Schedule New Exam
            </button>
          </div>

          {/* Scheduled Exams list */}
          {exams.length === 0 ? (
            <div className="p-12 border-2 border-dashed border-slate-200 rounded-3xl text-center bg-white shadow-sm flex flex-col items-center justify-center">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center mb-4">
                <BookOpen className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800 mb-1">No Examination Papers Scheduled Yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mb-6">
                You have not scheduled any examination papers yet. Configure test settings, link questions from your questions bank, and submit for admin activation.
              </p>
              <button
                type="button"
                onClick={() => handleOpenExamModal()}
                className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl shadow-sm transition-all cursor-pointer"
              >
                <Plus size={15} /> Schedule Your First Exam
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {exams.map((exam) => {
                const sSubject = subjects.find(s => s.id === exam.subjectId);
                const sClass = classes.find(c => c.id === exam.classId);
                return (
                  <div key={exam.id} className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <span className="px-2 py-0.5 bg-blue-50 text-[#2563EB] font-bold text-[9px] uppercase tracking-wider rounded border border-blue-100 line-clamp-1">
                          {sSubject ? sSubject.name : 'Subject'}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider ${
                            exam.examType === 'THEORY_ONLY' 
                              ? 'bg-purple-50 text-purple-700 border border-purple-200'
                              : exam.examType === 'HYBRID'
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}>
                            {exam.examType === 'THEORY_ONLY' ? 'Theory Only' : exam.examType === 'HYBRID' ? 'Hybrid' : 'Objective'}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                            exam.isApproved 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {exam.isApproved ? 'Approved' : 'Pending Approval'}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                            exam.isPublished ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}>
                            {exam.isPublished ? 'Live' : 'Draft'}
                          </span>
                        </div>
                      </div>

                      <h3 className="font-bold text-slate-900 text-sm mt-3 leading-snug">{exam.title}</h3>
                      <div className="flex items-center justify-between mt-1 text-[11px] text-slate-500 font-medium">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>Class: <b className="text-slate-800">{sClass ? sClass.name : 'All classes'}</b></span>
                          {exam.armId ? (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              Stream: {arms.find(a => a.id === exam.armId)?.name || exam.armId}
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                              All Streams (General)
                            </span>
                          )}
                        </div>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase ${
                          exam.resultsReleased ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' : 'bg-orange-50 text-orange-700 border border-orange-100'
                        }`}>
                          {exam.resultsReleased ? 'Released' : 'Scores On-Hold'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 border-y py-2.5 my-3.5 text-[11px] font-medium text-slate-500">
                        {exam.examType !== 'THEORY_ONLY' && (
                          <div>Obj: <b className="text-slate-900">{exam.questionIds?.length || 0} Qs ({exam.totalObjectiveMarks || exam.questionIds?.length || 0} pts)</b></div>
                        )}
                        {exam.examType !== 'OBJECTIVE_ONLY' && (
                          <div>Theory: <b className="text-slate-900">{exam.theoryConfig?.questions?.length || 0} Qs ({exam.theoryConfig?.totalTheoryMarks || 0} pts)</b></div>
                        )}
                        <div>Duration: <b className="text-slate-900">{exam.duration} mins</b></div>
                        <div>Passing: <b className="text-slate-900">{exam.passMark}%</b></div>
                        <div>Calc: <b className="text-slate-900 capitalize">{exam.allowCalculator}</b></div>
                      </div>
                    </div>

                    {(exam.examType === 'THEORY_ONLY' || exam.examType === 'HYBRID') && (
                      <div className="px-1 pb-1">
                        <button
                          type="button"
                          onClick={() => setActiveTab('theory-marking')}
                          className="w-full py-2 px-3 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <PenTool size={13} />
                          <span>Mark Theory Broadsheet</span>
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 px-1 pb-1">
                      <button
                        type="button"
                        onClick={() => setLiveMonitorExam(exam)}
                        className="w-full py-2 px-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Radio size={13} />
                        <span>Live Monitor</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPrintablePaperExam(exam)}
                        className="w-full py-2 px-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        title="Preview & Print compact Question Paper or Marking Scheme"
                      >
                        <Printer size={13} />
                        <span>Print Paper</span>
                      </button>
                    </div>

                    <div className="flex justify-between items-center pt-2 gap-2">
                      <button
                        onClick={() => handleTogglePublish(exam)}
                        className={`flex-1 text-center py-2 border rounded-xl text-[10px] font-bold cursor-pointer transition-colors ${
                          exam.isPublished 
                            ? 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100' 
                            : 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100'
                        }`}
                      >
                        {exam.isPublished ? 'Set to Draft' : 'Publish Live'}
                      </button>
                      <button
                        onClick={() => handleToggleReleaseResults(exam.id, Boolean(exam.resultsReleased))}
                        className={`px-2 py-2 border rounded-xl text-[10px] font-extrabold transition-all cursor-pointer ${
                          exam.resultsReleased 
                            ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100' 
                            : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                        }`}
                        title={exam.resultsReleased ? 'Unpublish & Hold Results' : 'Release results to candidates'}
                      >
                        {exam.resultsReleased ? 'Hold Results' : 'Release'}
                      </button>
                      <button
                        onClick={() => handleToggleReviewAnswers(exam.id, exam.allowReviewMissedAnswers !== false)}
                        className={`px-2 py-2 border rounded-xl text-[10px] font-extrabold transition-all cursor-pointer ${
                          exam.allowReviewMissedAnswers !== false 
                            ? 'bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100' 
                            : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                        }`}
                        title={exam.allowReviewMissedAnswers !== false ? 'Unpublish / Hide Answer Review' : 'Release Answer Review to candidates'}
                      >
                        {exam.allowReviewMissedAnswers !== false ? 'Hide Review' : 'Release Review'}
                      </button>
                      <button
                        onClick={() => handleOpenExamModal(exam)}
                        className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-900 rounded-xl text-[10px] font-bold transition-all cursor-pointer"
                        title="Edit exam"
                      >
                        <Edit size={12} />
                      </button>
                      <button
                        onClick={() => handleDeleteExam(exam.id)}
                        className="p-2 border border-red-150 text-red-500 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
                        title="Delete exam"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab: QUESTIONS BANK */}
      {activeTab === 'questions' && (
        <div className="p-8 space-y-8 max-w-6xl no-print">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <FolderOpen className="text-[#2563EB]" size={20} />
                <span>Institutional Questions Registry</span>
              </h2>
              <p className="text-xs text-slate-500 font-medium">Create and filter test items by session, term, class, and subject folders</p>
            </div>
            
            <div className="flex items-center gap-3 self-start md:self-auto flex-wrap">
              {/* Folder/Flat View Toggle pills */}
              <div className="flex bg-slate-100 p-1 rounded-xl items-center gap-1 border border-slate-200/50">
                <button 
                  type="button"
                  onClick={() => setQuestionsViewMode('folder')} 
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${questionsViewMode === 'folder' ? 'bg-white shadow-sm text-[#2563EB]' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  <Folder size={12} /> Folder View
                </button>
                <button 
                  type="button"
                  onClick={() => setQuestionsViewMode('flat')} 
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1 cursor-pointer ${questionsViewMode === 'flat' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  <Search size={12} /> Search List
                </button>
              </div>

              <div className="flex gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setIsBulkImportModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
                >
                  <Upload size={13} /> Bulk Import (CSV)
                </button>
                <button
                  type="button"
                  onClick={handleOpenAiModal}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-750 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
                >
                  <Sparkles size={13} /> Generate with AI
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenQuestionModal()}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  <Plus size={13} /> Add Question
                </button>
              </div>
            </div>
          </div>

          {/* Selection Basket floating board */}
          {selectedQIds.length > 0 && (
            <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-ping shrink-0" />
                <div>
                  <h4 className="text-xs font-bold tracking-wide text-white uppercase font-mono">Question selection basket active</h4>
                  <p className="text-[11px] text-slate-400 font-medium">{selectedQIds.length} items checked for batch pipeline</p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      handleAddSelectedQuestionsToExam(e.target.value);
                      e.target.value = '';
                    }
                  }}
                  className="px-2.5 py-1.5 bg-slate-850 border border-slate-700 hover:border-slate-500 rounded-xl text-xs outline-none cursor-pointer font-bold text-blue-400 max-w-[200px]"
                >
                  <option value="">🔗 Link selected to Exam...</option>
                  {exams.map(e => (
                    <option key={e.id} value={e.id}>{e.title}</option>
                  ))}
                </select>

                <button
                  onClick={() => setIsBulkMoveOpen(true)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  📦 Bulk Move Folder
                </button>

                <button
                  onClick={handleBulkDeleteQuestions}
                  className="px-3 py-1.5 bg-red-950 hover:bg-red-900 border border-red-800 text-red-200 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  🗑️ Bulk Delete
                </button>

                <button
                  onClick={() => setSelectedQIds([])}
                  className="px-3 py-1.5 text-xs text-slate-400 font-bold hover:text-white cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>
          )}

          {/* Bulk Re-assign Modal / Popup */}
          {isBulkMoveOpen && (
            <div className="fixed inset-0 z-[999] bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm">
              <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-2xl space-y-4 text-slate-900 text-left">
                <h3 className="font-bold text-sm text-slate-900">Bulk Re-assign Selected Questions</h3>
                <p className="text-xs text-slate-500 leading-normal">
                  Change the folder assignments for the {selectedQIds.length} selected questions in bulk. Leave blank to retain existing values.
                </p>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Target Class Folder</label>
                    <select
                      value={bulkMoveClassId}
                      onChange={(e) => setBulkMoveClassId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50"
                    >
                      <option value="">Leave unchanged</option>
                      {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Target Term Folder</label>
                    <select
                      value={bulkMoveTerm}
                      onChange={(e) => setBulkMoveTerm(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50"
                    >
                      <option value="">Leave unchanged</option>
                      <option value="First Term">First Term</option>
                      <option value="Second Term">Second Term</option>
                      <option value="Third Term">Third Term</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase">Academic Session</label>
                    <input
                      type="text"
                      placeholder="e.g. 2025/2026 (Leave empty to keep current)"
                      value={bulkMoveSession}
                      onChange={(e) => setBulkMoveSession(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none bg-slate-50"
                    />
                  </div>
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    onClick={() => setIsBulkMoveOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleBulkMoveQuestions}
                    className="px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Re-assign Folder
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Column: Explorer or Search List */}
            <div className="lg:col-span-2 space-y-5">
              
              {/* Explorer navigation / Breadcrumb bar */}
              {questionsViewMode === 'folder' && (
                <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl flex items-center gap-2 text-xs font-semibold text-slate-600 select-none overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setBrowseSession(null);
                      setBrowseTerm(null);
                      setBrowseClassId(null);
                      setBrowseSubjectId(null);
                    }}
                    className="hover:text-[#2563EB] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Home size={14} /> Home Folders
                  </button>
                  
                  {browseSession && (
                    <>
                      <ChevronRight size={12} className="text-slate-400 shrink-0" />
                      <button
                        type="button"
                        onClick={() => {
                          setBrowseTerm(null);
                          setBrowseClassId(null);
                          setBrowseSubjectId(null);
                        }}
                        className="hover:text-[#2563EB] shrink-0 cursor-pointer"
                      >
                        {browseSession}
                      </button>
                    </>
                  )}

                  {browseTerm && (
                    <>
                      <ChevronRight size={12} className="text-slate-400 shrink-0" />
                      <button
                        type="button"
                        onClick={() => {
                          setBrowseClassId(null);
                          setBrowseSubjectId(null);
                        }}
                        className="hover:text-[#2563EB] shrink-0 cursor-pointer"
                      >
                        {browseTerm}
                      </button>
                    </>
                  )}

                  {browseClassId && (
                    <>
                      <ChevronRight size={12} className="text-slate-400 shrink-0" />
                      <button
                        type="button"
                        onClick={() => {
                          setBrowseSubjectId(null);
                        }}
                        className="hover:text-[#2563EB] shrink-0 cursor-pointer"
                      >
                        {classes.find(c => c.id === browseClassId)?.name || 'Class'}
                      </button>
                    </>
                  )}

                  {browseSubjectId && (
                    <>
                      <ChevronRight size={12} className="text-slate-400 shrink-0" />
                      <span className="text-slate-800 shrink-0">
                        {subjects.find(s => s.id === browseSubjectId)?.name || 'Subject'}
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* VIEW: Folder Navigation Grid */}
              {questionsViewMode === 'folder' && (
                <div className="space-y-4">
                  {/* LEVEL 0: Browse Sessions */}
                  {browseSession === null && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {(() => {
                        const uniqueSessions = Array.from(new Set([
                          schoolSettings?.currentSession || '2025/2026',
                          ...visibleQuestions.map(q => q.session).filter(Boolean)
                        ]));
                        return uniqueSessions.map((sessionName) => {
                          const count = visibleQuestions.filter(q => q.session === sessionName).length;
                          return (
                            <button
                              key={sessionName}
                              onClick={() => setBrowseSession(sessionName)}
                              className="p-5 bg-white border border-slate-200 hover:border-blue-300 rounded-2xl hover:bg-blue-50/10 text-left transition-all shadow-sm cursor-pointer flex items-center gap-4 group"
                            >
                              <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-150 flex items-center justify-center text-amber-500 group-hover:text-amber-600 shrink-0">
                                <Folder className="w-6 h-6 fill-amber-100" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-slate-800 uppercase tracking-tight truncate">{sessionName}</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5 tracking-wider">{count} questions registered</p>
                              </div>
                            </button>
                          );
                        });
                      })()}
                    </div>
                  )}

                  {/* LEVEL 1: Browse Terms */}
                  {browseSession !== null && browseTerm === null && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {['First Term', 'Second Term', 'Third Term'].map((termName) => {
                        const count = visibleQuestions.filter(q => q.session === browseSession && q.term === termName).length;
                        return (
                          <button
                            key={termName}
                            onClick={() => setBrowseTerm(termName)}
                            className="p-5 bg-white border border-slate-200 hover:border-blue-300 rounded-2xl hover:bg-blue-50/10 text-left transition-all shadow-sm cursor-pointer flex items-center gap-4 group"
                          >
                            <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-150 flex items-center justify-center text-amber-500 group-hover:text-amber-600 shrink-0">
                              <Folder className="w-6 h-6 fill-amber-100" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-slate-800 tracking-tight truncate">{termName}</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5 tracking-wider">{count} items</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* LEVEL 2: Browse Classes */}
                  {browseSession !== null && browseTerm !== null && browseClassId === null && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {myClasses.map((classObj) => {
                        const count = visibleQuestions.filter(q => q.session === browseSession && q.term === browseTerm && q.classId === classObj.id).length;
                        return (
                          <button
                            key={classObj.id}
                            onClick={() => setBrowseClassId(classObj.id)}
                            className="p-5 bg-white border border-slate-200 hover:border-blue-300 rounded-2xl hover:bg-blue-50/10 text-left transition-all shadow-sm cursor-pointer flex items-center gap-4 group"
                          >
                            <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-150 flex items-center justify-center text-amber-500 group-hover:text-amber-600 shrink-0">
                              <Folder className="w-6 h-6 fill-amber-100" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-slate-800 tracking-tight truncate">{classObj.name}</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5 tracking-wider">{count} items registered</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* LEVEL 3: Browse Subjects */}
                  {browseSession !== null && browseTerm !== null && browseClassId !== null && browseSubjectId === null && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {mySubjects.map((subjObj) => {
                        const count = visibleQuestions.filter(q => q.session === browseSession && q.term === browseTerm && q.classId === browseClassId && q.subjectId === subjObj.id).length;
                        return (
                          <button
                            key={subjObj.id}
                            onClick={() => setBrowseSubjectId(subjObj.id)}
                            className="p-5 bg-white border border-slate-200 hover:border-blue-300 rounded-2xl hover:bg-blue-50/10 text-left transition-all shadow-sm cursor-pointer flex items-center gap-4 group"
                          >
                            <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-150 flex items-center justify-center text-amber-500 group-hover:text-amber-600 shrink-0">
                              <Folder className="w-6 h-6 fill-amber-100" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-slate-800 tracking-tight truncate">{subjObj.name}</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5 tracking-wider">{count} questions in directory</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* LEVEL 4: Browse Leaf Questions List inside Folder */}
                  {browseSession !== null && browseTerm !== null && browseClassId !== null && browseSubjectId !== null && (
                    <div className="space-y-4">
                      {(() => {
                        const folderQuestions = visibleQuestions.filter(q => 
                          q.session === browseSession &&
                          q.term === browseTerm &&
                          q.classId === browseClassId &&
                          q.subjectId === browseSubjectId
                        );
                        
                        const folderSearchFiltered = folderQuestions.filter(q => 
                          q.content.toLowerCase().includes(qSearchQuery.toLowerCase()) || 
                          (q.topic && q.topic.toLowerCase().includes(qSearchQuery.toLowerCase()))
                        );

                        const isAllSelected = folderSearchFiltered.length > 0 && folderSearchFiltered.every(q => selectedQIds.includes(q.id));

                        return (
                          <div className="space-y-4">
                            {/* Inner folder filter and Select-All controls */}
                            <div className="bg-white p-4 border border-slate-200 rounded-2xl flex items-center justify-between gap-3 flex-wrap shadow-sm">
                              <div className="relative flex-1 min-w-[200px]">
                                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                                  <Search size={14} />
                                </span>
                                <input
                                  type="text"
                                  placeholder="Search keywords in this folder..."
                                  value={qSearchQuery}
                                  onChange={(e) => setQSearchQuery(e.target.value)}
                                  className="w-full pl-9 pr-3 py-1.5 border border-slate-200 bg-slate-50 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                                />
                              </div>

                              {folderSearchFiltered.length > 0 && (
                                <button
                                  type="button"
                                  onClick={handleToggleSelectAllFolder}
                                  className="px-3.5 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 cursor-pointer flex items-center gap-2 transition-all"
                                >
                                  <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center font-bold text-[9px] ${isAllSelected ? 'bg-blue-600 border-blue-600 text-white' : 'bg-slate-50 text-transparent'}`}>
                                    ✓
                                  </span>
                                  {isAllSelected ? 'Deselect Entire Folder' : 'Select Entire Folder'}
                                </button>
                              )}
                            </div>

                            {/* Question list */}
                            {folderSearchFiltered.length === 0 ? (
                              <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl text-slate-400 text-xs font-semibold select-none space-y-3">
                                <p>No questions matched filter or directory parameters in this folder.</p>
                                <div className="flex items-center justify-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={handleOpenAiModal}
                                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-sm"
                                  >
                                    <Sparkles size={13} /> Generate with AI for this folder
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenQuestionModal()}
                                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-all"
                                  >
                                    <Plus size={13} /> Add Manual Question
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-3">
                                {folderSearchFiltered.map((q) => {
                                  const isSelected = selectedQIds.includes(q.id);
                                  return (
                                    <div 
                                      key={q.id} 
                                      className={`bg-white border rounded-2xl p-5 shadow-sm space-y-3 relative transition-all ${
                                        isSelected ? 'border-blue-300 ring-1 ring-blue-100 bg-blue-50/5' : 'border-slate-200 hover:border-slate-300'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between border-b pb-2">
                                        <div className="flex items-center gap-2.5">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setSelectedQIds(prev => 
                                                prev.includes(q.id) ? prev.filter(id => id !== q.id) : [...prev, q.id]
                                              );
                                            }}
                                            className={`w-4.5 h-4.5 rounded-lg border flex items-center justify-center cursor-pointer transition-all ${
                                              isSelected ? 'bg-blue-600 border-blue-600 text-white shadow' : 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-transparent'
                                            }`}
                                          >
                                            <span className="text-[9px] font-black">✓</span>
                                          </button>
                                          
                                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                            Topic: {q.topic || 'General Syllabus'} • Marks: {q.marks}
                                          </span>
                                        </div>

                                        <div className="flex gap-2">
                                          <button
                                            onClick={() => handleOpenQuestionModal(q)}
                                            className="text-slate-400 hover:text-blue-600 transition-colors cursor-pointer p-1 rounded-lg"
                                          >
                                            <Edit size={13} />
                                          </button>
                                          <button
                                            onClick={() => handleDeleteQuestion(q.id)}
                                            className="text-slate-400 hover:text-red-600 transition-colors cursor-pointer p-1 rounded-lg"
                                          >
                                            <Trash2 size={13} />
                                          </button>
                                        </div>
                                      </div>

                                      <RichTextDisplay content={q.content} className="text-xs font-semibold text-slate-900 leading-relaxed" />

                                      {q.type === 'MULTIPLE_CHOICE' && (
                                        <div className="grid grid-cols-2 gap-2 text-[11px] font-medium text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                                          <div>A. {q.optionA}</div>
                                          <div>B. {q.optionB}</div>
                                          <div>C. {q.optionC}</div>
                                          <div>D. {q.optionD}</div>
                                        </div>
                                      )}

                                      <div className="flex justify-between items-center text-[10px] font-bold pt-1.5">
                                        <span className="text-emerald-600 uppercase tracking-wider bg-emerald-50/70 border border-emerald-100 px-2 py-0.5 rounded">
                                          Answer: {q.correctAnswer}
                                        </span>
                                        <span className="text-slate-400 font-mono">
                                          Difficulty: {q.difficulty}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}

              {/* VIEW: Search Registry (Traditional flat list with checkboxes) */}
              {questionsViewMode === 'flat' && (
                <div className="space-y-4">
                  <div className="bg-white p-4 border border-slate-200 rounded-2xl flex gap-3 flex-wrap">
                    <div className="relative flex-1 min-w-[200px]">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                        <Search size={14} />
                      </span>
                      <input
                        type="text"
                        placeholder="Search key content, syllabus topics, or folders..."
                        value={qSearchQuery}
                        onChange={(e) => setQSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 border border-slate-200 bg-slate-50 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                      />
                    </div>
                    <select
                      value={qSubjectFilter}
                      onChange={(e) => setQSubjectFilter(e.target.value)}
                      className="px-3 py-1.5 border border-slate-200 bg-slate-50 rounded-xl text-xs font-bold outline-none cursor-pointer"
                    >
                      <option value="ALL">All Subjects</option>
                      {mySubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>

                  {filteredQuestions.length === 0 ? (
                    <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl text-slate-400 text-xs font-semibold select-none">
                      No question registry records match your query.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredQuestions.map((q) => {
                        const sSubj = subjects.find(s => s.id === q.subjectId);
                        const isSelected = selectedQIds.includes(q.id);
                        return (
                          <div 
                            key={q.id} 
                            className={`bg-white border rounded-2xl p-5 shadow-sm space-y-3 relative transition-all ${
                              isSelected ? 'border-blue-300 ring-1 ring-blue-100 bg-blue-50/5' : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between border-b pb-2">
                              <div className="flex items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedQIds(prev => 
                                      prev.includes(q.id) ? prev.filter(id => id !== q.id) : [...prev, q.id]
                                    );
                                  }}
                                  className={`w-4.5 h-4.5 rounded-lg border flex items-center justify-center cursor-pointer transition-all ${
                                    isSelected ? 'bg-blue-600 border-blue-600 text-white shadow' : 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-transparent'
                                  }`}
                                >
                                  <span className="text-[9px] font-black">✓</span>
                                </button>

                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                  {sSubj ? sSubj.name : 'Mathematics'} {q.topic ? `• Topic: ${q.topic}` : ''} {q.term ? `• Folder: ${q.term}` : ''}
                                </span>
                              </div>

                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleOpenQuestionModal(q)}
                                  className="text-slate-400 hover:text-blue-600 transition-colors cursor-pointer p-1 rounded-lg"
                                >
                                  <Edit size={13} />
                                </button>
                                <button
                                  onClick={() => handleDeleteQuestion(q.id)}
                                  className="text-slate-400 hover:text-red-600 transition-colors cursor-pointer p-1 rounded-lg"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>

                            <RichTextDisplay content={q.content} className="text-xs font-semibold text-slate-900 leading-relaxed" />

                            {q.type === 'MULTIPLE_CHOICE' && (
                              <div className="grid grid-cols-2 gap-2 text-[11px] font-medium text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                                <div>A. {q.optionA}</div>
                                <div>B. {q.optionB}</div>
                                <div>C. {q.optionC}</div>
                                <div>D. {q.optionD}</div>
                              </div>
                            )}

                            <div className="flex justify-between items-center text-[10px] font-bold pt-1.5">
                              <span className="text-emerald-600 uppercase tracking-wider bg-emerald-50/70 border border-emerald-100 px-2 py-0.5 rounded">
                                Answer: {q.correctAnswer}
                              </span>
                              <span className="text-slate-400 font-mono">
                                Marks: {q.marks} • Difficulty: {q.difficulty}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Column: Drag & Drop Question CSV Importer Card */}
            <div className="space-y-4">
              <div className="bg-white p-5 border border-slate-200 rounded-2xl space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                      <Upload size={16} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">Drag & Drop Question Import</h3>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">Institutional Batch Seeder</p>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed">
                  Fast, validated question batch seeding. You can include columns for <b>term</b>, <b>session</b>, and <b>classId</b> to automatically route questions into their respective curriculum folders, or assign them automatically upon upload.
                </p>

                {/* Dropzone trigger */}
                <div 
                  onClick={() => setIsBulkImportModalOpen(true)}
                  className="border-2 border-dashed border-blue-200 hover:border-blue-400 bg-blue-50/20 hover:bg-blue-50/50 rounded-2xl p-6 text-center cursor-pointer transition-all group select-none space-y-2.5"
                >
                  <div className="w-12 h-12 bg-white group-hover:scale-105 border border-blue-150 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm mx-auto transition-transform">
                    <FileText size={22} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors">
                      Drag & Drop CSV Spreadsheet Here
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      or click anywhere in this card to launch the Bulk Import Studio
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-600 text-white rounded-xl text-[11px] font-bold shadow-xs">
                    <Upload size={12} /> Launch Import Studio
                  </div>
                </div>

                {/* Template download & schema notice */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-150 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">CSV Specifications</span>
                    <button 
                      type="button"
                      onClick={handleDownloadQuestionTemplate} 
                      className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer hover:underline"
                    >
                      <Download size={12} /> Download Pre-Filled Template (.csv)
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-normal">
                    Includes all 14 recognized headers with 2 realistic sample question rows pre-configured: <br />
                    <code className="text-slate-600 bg-white px-1 py-0.5 rounded border border-slate-200 font-mono text-[9px]">content, optionA, optionB, optionC, optionD, correctAnswer, explanation, marks, difficulty, topic, type, classId, term, session</code>
                  </p>
                </div>
              </div>

              {/* Quick Question Bank Stats */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2">
                <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <BookOpen size={14} className="text-blue-600" /> Question Bank Inventory
                </h4>
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Total in Bank</p>
                    <p className="text-base font-bold text-slate-900 mt-0.5">{visibleQuestions.length}</p>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Selected for Bulk Action</p>
                    <p className="text-base font-bold text-blue-600 mt-0.5">{selectedQIds.length}</p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Tab: PERFORMANCE & RESULTS */}
      {activeTab === 'results' && (
        <div className="p-8 space-y-8 max-w-6xl no-print">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Institutional Result Matrices & Analytics</h2>
            <p className="text-xs text-slate-500 font-medium">Verify score distributions, filter by examination, and print official reports</p>
          </div>

          <div className="bg-white p-4 border border-slate-200 rounded-2xl flex items-center justify-between gap-3 flex-wrap">
            <select
              value={selectedResultExamId}
              onChange={(e) => {
                setSelectedResultExamId(e.target.value);
                setPrintableResultSlip(null);
                setPrintableBulkResults(null);
              }}
              className="px-4 py-2 bg-slate-50 border border-slate-250 rounded-xl text-xs font-bold outline-none cursor-pointer"
            >
              <option value="">Select Scheduled Exam Paper...</option>
              {exams.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
            </select>

            {selectedResultExamId && (
              <div className="flex items-center gap-2 flex-wrap">
                {(() => {
                  const activeExamObj = exams.find(e => e.id === selectedResultExamId);
                  if (!activeExamObj) return null;
                  const isReleased = Boolean(activeExamObj.resultsReleased);
                  const isReviewAllowed = activeExamObj.allowReviewMissedAnswers !== false;

                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => handleToggleReleaseResults(activeExamObj.id, isReleased)}
                        className={`flex items-center gap-1.5 px-3 py-2 font-extrabold text-xs rounded-xl shadow-xs transition-all cursor-pointer border ${
                          isReleased
                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white border-transparent'
                        }`}
                        title={isReleased ? 'Unpublish results for this entire exam' : 'Release results to all candidates'}
                      >
                        {isReleased ? <EyeOff size={13} /> : <Send size={13} />}
                        {isReleased ? 'Unpublish / Hold Results' : 'Publish & Release Results'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleReviewAnswers(activeExamObj.id, isReviewAllowed)}
                        className={`flex items-center gap-1.5 px-3 py-2 font-extrabold text-xs rounded-xl shadow-xs transition-all cursor-pointer border ${
                          isReviewAllowed
                            ? 'bg-purple-50 hover:bg-purple-100 text-purple-800 border-purple-200'
                            : 'bg-slate-700 hover:bg-slate-800 text-white border-transparent'
                        }`}
                        title={isReviewAllowed ? 'Unpublish / hide answer review' : 'Allow candidate answer review'}
                      >
                        {isReviewAllowed ? <EyeOff size={13} /> : <Eye size={13} />}
                        {isReviewAllowed ? 'Hide Answer Review' : 'Allow Answer Review'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePrintLedger(activeExamObj)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 font-extrabold text-xs text-white rounded-xl shadow-sm transition-all cursor-pointer"
                      >
                        <Printer size={13} /> Print Score Ledger
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintBulk(activeExamObj)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 font-extrabold text-xs text-white rounded-xl shadow-sm transition-all cursor-pointer"
                      >
                        <Printer size={13} /> Print Slips ({results.filter(r => String(r.examId) === String(selectedResultExamId) && (r.status === 'submitted' || r.status === 'completed')).length})
                      </button>
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          {selectedResultExamId ? (
            <div className="space-y-6">
              {/* Basic aggregated statistics */}
              {(() => {
                const examResultRecords = results.filter(r => String(r.examId) === String(selectedResultExamId) && (r.status === 'submitted' || r.status === 'completed'));
                if (examResultRecords.length === 0) {
                  return <div className="text-center p-8 bg-white border border-slate-200 rounded-2xl text-slate-400 text-xs font-medium select-none">No candidate responses recorded for this examination paper yet.</div>;
                }
                const scores = examResultRecords.map(r => (r.score / r.totalPossible) * 100);
                const highest = Math.max(...scores).toFixed(1);
                const lowest = Math.min(...scores).toFixed(1);
                const average = (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1);
                const activeExamObj = exams.find(e => e.id === selectedResultExamId);
                const passCount = scores.filter(s => s >= (activeExamObj?.passMark || 50)).length;
                const passRate = ((passCount / scores.length) * 100).toFixed(1);

                return (
                  <div className="space-y-6">
                    {/* Aggregated widgets */}
                    <div className="grid grid-cols-4 gap-4">
                      <div className="bg-white p-5 border border-slate-200/80 rounded-2xl shadow-sm">
                        <p className="text-[10px] text-slate-400 font-bold uppercase select-none">Highest Grade</p>
                        <h4 className="text-xl font-black text-emerald-600 mt-1">{highest}%</h4>
                      </div>
                      <div className="bg-white p-5 border border-slate-200/80 rounded-2xl shadow-sm">
                        <p className="text-[10px] text-slate-400 font-bold uppercase select-none">Lowest Grade</p>
                        <h4 className="text-xl font-black text-red-500 mt-1">{lowest}%</h4>
                      </div>
                      <div className="bg-white p-5 border border-slate-200/80 rounded-2xl shadow-sm">
                        <p className="text-[10px] text-slate-400 font-bold uppercase select-none">Mean Average Score</p>
                        <h4 className="text-xl font-black text-blue-600 mt-1">{average}%</h4>
                      </div>
                      <div className="bg-white p-5 border border-slate-200/80 rounded-2xl shadow-sm">
                        <p className="text-[10px] text-slate-400 font-bold uppercase select-none">Passing Rate</p>
                        <h4 className="text-xl font-black text-indigo-600 mt-1">{passRate}%</h4>
                      </div>
                    </div>

                    {/* Candidates responses list */}
                    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
                            <th className="p-4">Candidate full Name</th>
                            <th className="p-4">Admission Number</th>
                            <th className="p-4">Raw score</th>
                            <th className="p-4">Percentage</th>
                            <th className="p-4">Release Status</th>
                            <th className="p-4">Violations Flagged</th>
                            <th className="p-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {examResultRecords.map((r) => {
                            const studentObj = students.find(s => s.id === r.studentId || s.username === r.studentId || s.admissionNo === r.studentId);
                            const percent = ((r.score / r.totalPossible) * 100).toFixed(1);
                            const isPassed = Number(percent) >= (activeExamObj?.passMark || 50);
                            const isIndividuallyReleased = r.resultsReleased !== false;

                            return (
                              <React.Fragment key={r.id}>
                                <tr>
                                  <td className="p-4 font-bold text-slate-900">
                                    {studentObj ? `${studentObj.lastName}, ${studentObj.firstName}` : 'Unknown Student'}
                                  </td>
                                <td className="p-4 font-mono text-slate-500">{studentObj?.admissionNo || 'N/A'}</td>
                                <td className="p-4 font-bold">{r.score} / {r.totalPossible}</td>
                                <td className="p-4">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isPassed ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
                                    {percent}% ({isPassed ? 'PASS' : 'FAIL'})
                                  </span>
                                </td>
                                <td className="p-4">
                                  <div className="flex items-center gap-1.5">
                                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                      isIndividuallyReleased
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-amber-50 text-amber-800 border-amber-200'
                                    }`}>
                                      {isIndividuallyReleased ? 'Released' : 'On-Hold'}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleToggleIndividualResultRelease(r.id, isIndividuallyReleased)}
                                      className={`px-2 py-0.5 rounded-md text-[9px] font-bold cursor-pointer transition-colors border ${
                                        isIndividuallyReleased
                                          ? 'bg-amber-100/60 hover:bg-amber-200/70 border-amber-300 text-amber-900'
                                          : 'bg-emerald-600 hover:bg-emerald-700 text-white border-transparent'
                                      }`}
                                      title={isIndividuallyReleased ? 'Hold candidate result' : 'Release to candidate'}
                                    >
                                      {isIndividuallyReleased ? 'Hold' : 'Release'}
                                    </button>
                                  </div>
                                </td>
                                <td className="p-4">
                                  <div className="space-y-1">
                                    <span className={`font-mono text-xs px-2 py-0.5 rounded-full inline-block ${
                                      r.violations > 0 
                                        ? 'bg-rose-100 text-rose-700 font-bold border border-rose-200' 
                                        : 'text-slate-400'
                                    }`}>
                                      {r.violations} {r.violations === 1 ? 'violation' : 'violations'}
                                    </span>

                                    {r.malpracticeDecision && (
                                      <div>
                                        <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                                          r.malpracticeDecision === 'FAILED'
                                            ? 'bg-red-600 text-white'
                                            : 'bg-emerald-600 text-white'
                                        }`}>
                                          {r.malpracticeDecision === 'FAILED' ? 'Disqualified (Admin)' : 'Reseat Allowed (Admin)'}
                                        </span>
                                      </div>
                                    )}

                                    {r.violations > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => setExpandedViolationResultId(expandedViolationResultId === r.id ? null : r.id)}
                                        className="text-[10px] text-blue-600 hover:text-blue-800 font-semibold underline block cursor-pointer"
                                      >
                                        {expandedViolationResultId === r.id ? 'Hide Details ▲' : 'View Explanations ▼'}
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="p-4 text-right">
                                  <button
                                    onClick={() => handlePrintSlip(r, activeExamObj, studentObj)}
                                    className="inline-flex items-center gap-1 px-3 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-[10px] font-bold text-slate-700 cursor-pointer transition-colors"
                                  >
                                    <Printer size={12} /> Print Result Slip
                                  </button>
                                </td>
                              </tr>
                              {expandedViolationResultId === r.id && (
                                <tr key={`${r.id}-violations`} className="bg-rose-50/40 border-b border-rose-200/60">
                                  <td colSpan={7} className="p-4">
                                    <div className="bg-white border border-rose-200 rounded-xl p-4 shadow-sm space-y-3">
                                      <div className="flex items-center justify-between border-b pb-2">
                                        <div className="flex items-center gap-2">
                                          <ShieldAlert className="text-rose-600" size={16} />
                                          <h4 className="font-bold text-xs text-rose-900">
                                            Proctoring Incident Logs: {studentObj ? `${studentObj.lastName}, ${studentObj.firstName}` : 'Candidate'} ({studentObj?.admissionNo || 'N/A'})
                                          </h4>
                                        </div>
                                        <div className="text-[11px] text-slate-500 font-medium">
                                          Total Detected Infractions: <span className="font-bold text-rose-700">{r.violations}</span>
                                        </div>
                                      </div>

                                      {/* Violation explanations list */}
                                      {r.violationLogs && r.violationLogs.length > 0 ? (
                                        <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                                          {r.violationLogs.map((log: any, logIdx: number) => {
                                            const timeStr = log.timestamp ? new Date(log.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Logged';
                                            return (
                                              <div key={logIdx} className="p-2.5 bg-rose-50/70 border border-rose-150 rounded-lg text-xs flex items-start gap-3">
                                                <span className="font-mono text-[10px] text-rose-600 font-bold bg-white px-1.5 py-0.5 rounded border shrink-0">
                                                  {timeStr}
                                                </span>
                                                <div className="flex-1">
                                                  <div className="flex items-center gap-2">
                                                    <span className="font-bold text-[11px] uppercase tracking-wide text-rose-800">
                                                      {log.type === 'TAB_SWITCH' ? 'Tab Switch / Window Minimized' : log.type === 'FULLSCREEN_EXIT' ? 'Fullscreen Exited' : log.type === 'WINDOW_BLUR' ? 'Window Lost Focus' : log.type || 'Security Infraction'}
                                                    </span>
                                                  </div>
                                                  <p className="text-[11px] text-slate-700 mt-0.5 leading-relaxed">
                                                    {log.explanation || 'System security infraction recorded.'}
                                                  </p>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      ) : (
                                        <p className="text-xs text-rose-700 italic">
                                          {r.violations} violations logged via browser focus and security sensors during this exam session.
                                        </p>
                                      )}

                                      {/* Administrative Disposition */}
                                      <div className="pt-2 border-t flex items-center justify-between text-xs bg-slate-50 -mx-4 -mb-4 p-3 rounded-b-xl">
                                        <span className="text-[11px] font-bold text-slate-600">
                                          Administrative Malpractice Status:
                                        </span>
                                        <div className="flex items-center gap-2">
                                          {r.malpracticeDecision ? (
                                            <span className={`px-2 py-0.5 rounded font-black text-[10px] uppercase ${
                                              r.malpracticeDecision === 'FAILED'
                                                ? 'bg-red-600 text-white'
                                                : 'bg-emerald-600 text-white'
                                            }`}>
                                              {r.malpracticeDecision === 'FAILED' ? 'Disqualified / Failed by Admin' : 'Reseat Authorized by Admin'}
                                            </span>
                                          ) : (
                                            <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-amber-100 text-amber-800 border border-amber-300">
                                              Pending Admin Review
                                            </span>
                                          )}
                                          {r.adminDecisionNotes && (
                                            <span className="text-[11px] text-slate-500 italic max-w-xs truncate" title={r.adminDecisionNotes}>
                                              "{r.adminDecisionNotes}"
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })}
                        </tbody>
                      </table>
                    </div>

                    {/* Dedicated Examination Proctoring & Malpractice Incidents Report */}
                    {(() => {
                      const violationRecords = examResultRecords.filter(r => r.violations > 0 || (r.violationLogs && r.violationLogs.length > 0));
                      if (violationRecords.length === 0) return null;

                      return (
                        <div className="bg-white border border-rose-200 rounded-2xl p-5 shadow-sm space-y-4">
                          <div className="flex items-center justify-between border-b pb-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
                                <ShieldAlert size={18} />
                              </div>
                              <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                  Proctoring Security & Malpractice Incidents Report
                                </h3>
                                <p className="text-xs text-slate-500">
                                  Instances of security violations with explanations. The administrator adjudicates whether to fail candidates or permit reseats.
                                </p>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold font-mono">
                              {violationRecords.length} Flagged {violationRecords.length === 1 ? 'Candidate' : 'Candidates'}
                            </span>
                          </div>

                          <div className="space-y-3">
                            {violationRecords.map(r => {
                              const sObj = students.find(s => s.id === r.studentId || s.username === r.studentId || s.admissionNo === r.studentId);
                              return (
                                <div key={r.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-xs">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-slate-800">
                                        {sObj ? `${sObj.lastName}, ${sObj.firstName}` : 'Candidate'}
                                      </span>
                                      <span className="font-mono text-slate-500 text-[11px]">
                                        (Adm: {sObj?.admissionNo || 'N/A'})
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 text-[11px]">
                                        {r.violations} Violations
                                      </span>
                                      {r.malpracticeDecision ? (
                                        <span className={`px-2 py-0.5 rounded font-black text-[10px] uppercase ${
                                          r.malpracticeDecision === 'FAILED'
                                            ? 'bg-red-600 text-white'
                                            : 'bg-emerald-600 text-white'
                                        }`}>
                                          {r.malpracticeDecision === 'FAILED' ? 'Admin Action: Disqualified' : 'Admin Action: Reseat Permitted'}
                                        </span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-amber-100 text-amber-800 border border-amber-300">
                                          Admin Action: Pending Review
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Violation occurrences */}
                                  {r.violationLogs && r.violationLogs.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                      {r.violationLogs.map((log: any, logIdx: number) => {
                                        const timeStr = log.timestamp ? new Date(log.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Logged';
                                        return (
                                          <div key={logIdx} className="p-2.5 bg-white border border-rose-150 rounded-lg space-y-1">
                                            <div className="flex items-center justify-between">
                                              <span className="font-bold text-[10px] uppercase text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded">
                                                {log.type === 'TAB_SWITCH' ? 'Tab Switch / Minimized' : log.type === 'FULLSCREEN_EXIT' ? 'Fullscreen Exited' : log.type === 'WINDOW_BLUR' ? 'Window Lost Focus' : log.type || 'Violation'}
                                              </span>
                                              <span className="font-mono text-[10px] text-slate-500 font-bold">{timeStr} WAT</span>
                                            </div>
                                            <p className="text-[11px] text-slate-700 leading-relaxed font-medium">
                                              {log.explanation || 'Sensor registered proctor infraction.'}
                                            </p>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <p className="text-[11px] text-slate-600 italic">
                                      Sensor flagged {r.violations} security breach warnings during this candidate's testing session.
                                    </p>
                                  )}

                                  {r.adminDecisionNotes && (
                                    <div className="bg-white p-2 rounded-lg border border-slate-200 text-[11px] text-slate-600">
                                      <span className="font-bold text-slate-800">Admin Remarks: </span>
                                      {r.adminDecisionNotes}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="text-center p-12 bg-white border border-slate-200 rounded-2xl text-slate-400 text-xs font-semibold select-none">
              Please choose a scheduled exam paper in the selector dropdown above to view candidates results and analytics.
            </div>
          )}
        </div>
      )}

      {/* Tab: THEORY MARKING BROADSHEET */}
      {activeTab === 'theory-marking' && (
        <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6 no-print">
          <TheoryMarkingBroadsheet
            exams={exams}
            results={results}
            students={students}
            questions={questions}
            onRefreshResults={fetchResultsAndStudents}
            token={token}
            addToast={addToast}
          />
        </div>
      )}

      {/* Tab: STUDENT INQUIRIES & QUESTIONS */}
      {activeTab === 'inquiries' && (
        <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6 no-print">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <MessageSquare className="w-5 h-5" />
                </span>
                <h2 className="text-xl font-bold text-slate-900">Student Academic Inquiries & Questions</h2>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Respond to student questions with rich formatting, lists, tables, and mathematical formulas.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fetchInquiries()}
                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              >
                Refresh Inquiries
              </button>
            </div>
          </div>

          {/* Master-Detail Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Col: Inquiries List */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 space-y-3 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Inquiries ({inquiries.length})
                  </span>
                  <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg text-[11px] font-semibold text-slate-600">
                    <button
                      type="button"
                      onClick={() => setInquiryFilter('ALL')}
                      className={`px-2.5 py-1 rounded-md transition-all ${inquiryFilter === 'ALL' ? 'bg-white text-slate-900 shadow-2xs' : 'hover:text-slate-900'}`}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setInquiryFilter('OPEN')}
                      className={`px-2.5 py-1 rounded-md transition-all ${inquiryFilter === 'OPEN' ? 'bg-white text-amber-700 shadow-2xs' : 'hover:text-slate-900'}`}
                    >
                      Pending
                    </button>
                    <button
                      type="button"
                      onClick={() => setInquiryFilter('ANSWERED')}
                      className={`px-2.5 py-1 rounded-md transition-all ${inquiryFilter === 'ANSWERED' ? 'bg-white text-emerald-700 shadow-2xs' : 'hover:text-slate-900'}`}
                    >
                      Answered
                    </button>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-100 max-h-[640px] overflow-y-auto">
                {inquiries.filter(inq => {
                  if (inquiryFilter === 'OPEN') return inq.status === 'OPEN' || !inq.teacherReply;
                  if (inquiryFilter === 'ANSWERED') return inq.status === 'ANSWERED' || !!inq.teacherReply;
                  return true;
                }).length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs space-y-2">
                    <MessageCircle className="w-8 h-8 mx-auto text-slate-300 stroke-1" />
                    <p className="font-semibold">No questions found in this category</p>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                      When students ask questions from their portal or review incorrect test items, they appear here.
                    </p>
                  </div>
                ) : (
                  inquiries.filter(inq => {
                    if (inquiryFilter === 'OPEN') return inq.status === 'OPEN' || !inq.teacherReply;
                    if (inquiryFilter === 'ANSWERED') return inq.status === 'ANSWERED' || !!inq.teacherReply;
                    return true;
                  }).map(inq => {
                    const isSelected = selectedInquiry?.id === inq.id;
                    const isAnswered = inq.status === 'ANSWERED' || !!inq.teacherReply;

                    return (
                      <button
                        key={inq.id}
                        type="button"
                        onClick={() => {
                          setSelectedInquiry(inq);
                          setTeacherReplyText(inq.teacherReply || '');
                        }}
                        className={`w-full text-left p-4 transition-colors cursor-pointer flex flex-col gap-2 ${
                          isSelected ? 'bg-indigo-50/60 border-l-4 border-indigo-600' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs text-slate-900 line-clamp-1">
                            {inq.studentName || 'Student'}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            isAnswered 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {isAnswered ? 'Answered' : 'Pending'}
                          </span>
                        </div>

                        <div className="text-xs font-semibold text-slate-700 line-clamp-2">
                          {inq.title}
                        </div>

                        <div className="flex items-center gap-2 text-[10px] text-slate-500">
                          {inq.className && (
                            <span className="bg-slate-100 px-1.5 py-0.5 rounded font-medium text-slate-600">
                              {inq.className}
                            </span>
                          )}
                          {inq.subjectName && (
                            <span className="bg-slate-100 px-1.5 py-0.5 rounded font-medium text-slate-600">
                              {inq.subjectName}
                            </span>
                          )}
                          <span className="ml-auto text-slate-400">
                            {inq.createdAt ? new Date(inq.createdAt).toLocaleDateString() : ''}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Col: Selected Inquiry Details & Teacher Reply */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-xs p-6 space-y-6">
              {selectedInquiry ? (
                <div className="space-y-6">
                  {/* Inquiry Header */}
                  <div className="border-b border-slate-100 pb-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-md">
                        {selectedInquiry.subjectName || 'General Academic Question'}
                      </span>
                      <span className="text-xs text-slate-400">
                        {selectedInquiry.createdAt ? new Date(selectedInquiry.createdAt).toLocaleString() : ''}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {selectedInquiry.title}
                    </h3>

                    <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                      <span>Asked by: <strong>{selectedInquiry.studentName}</strong></span>
                      {selectedInquiry.className && <span>• Class: <strong>{selectedInquiry.className}</strong></span>}
                      {selectedInquiry.topic && <span>• Topic: <strong>{selectedInquiry.topic}</strong></span>}
                      {selectedInquiry.assignedTeacherName && <span>• Assigned To: <strong>{selectedInquiry.assignedTeacherName}</strong></span>}
                    </div>
                  </div>

                  {/* Question Content Display with KaTeX */}
                  <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4 space-y-2">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Student's Question & Details:
                    </div>
                    <RichTextDisplay
                      content={selectedInquiry.questionContent || selectedInquiry.questionText || '<em>No question text</em>'}
                      className="text-xs sm:text-sm text-slate-800 leading-relaxed"
                    />
                  </div>

                  {/* Previous Answer if any */}
                  {selectedInquiry.teacherReply && (
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                          Teacher Response on Record:
                        </span>
                        {selectedInquiry.answeredAt && (
                          <span className="text-[10px] text-emerald-700">
                            {new Date(selectedInquiry.answeredAt).toLocaleString()}
                          </span>
                        )}
                      </div>
                      <RichTextDisplay
                        content={selectedInquiry.teacherReply}
                        className="text-xs sm:text-sm text-emerald-900 leading-relaxed"
                      />
                    </div>
                  )}

                  {/* Response Editor using CbtRichTextEditor */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <Reply className="w-3.5 h-3.5 text-indigo-600" />
                        {selectedInquiry.teacherReply ? 'Update or Add to Your Explanation:' : 'Compose Teacher Explanation:'}
                      </label>
                      <span className="text-[11px] text-slate-400">
                        Math assistant & formatting enabled
                      </span>
                    </div>

                    <CbtRichTextEditor
                      mode="TEACHER"
                      value={teacherReplyText}
                      onChange={(val: any) => setTeacherReplyText(typeof val === 'string' ? val : (val?.html ?? ''))}
                      placeholder="Write your explanation or step-by-step solution here. Use Math Assistant for formulas ($x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}$), bullet points, and tables..."
                      minHeight="170px"
                      showCounts={true}
                    />

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={handleSendInquiryReply}
                        disabled={isSubmittingReply || !teacherReplyText.trim()}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-xs font-bold text-white rounded-xl flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {isSubmittingReply ? 'Sending Response...' : 'Send Response to Student'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-20 text-center text-slate-400 space-y-3">
                  <MessageSquare className="w-12 h-12 mx-auto text-slate-300 stroke-1" />
                  <div className="space-y-1">
                    <h4 className="font-bold text-slate-700 text-sm">Select an Inquiry to Review & Respond</h4>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      Choose any inquiry from the left panel to review the student's question and compose a rich explanation.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab: CLASS & STUDY GROUPS */}
      {activeTab === 'groups' && (
        <div className="p-4 sm:p-8 max-w-7xl mx-auto no-print">
          <StudyGroupsChat
            token={token}
            user={user}
            offeredSubjects={teacherOfferedSubjects}
            addToast={addToast}
          />
        </div>
      )}

      {/* Tab: MOCK PRACTICE EXAMS */}
      {activeTab === 'mock-exams' && (
        <div className="p-4 sm:p-8 max-w-7xl mx-auto no-print">
          <MockPracticeExams
            token={token}
            user={user}
            offeredSubjects={teacherOfferedSubjects}
            studyGroups={[]}
            addToast={addToast}
          />
        </div>
      )}

      {/* Tab: CLASS MONITORS */}
      {activeTab === 'monitors' && (
        <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-6 no-print animate-fade-in">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-200 pb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="text-blue-600" size={22} />
                Class Monitors & Academic Prefects
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Appoint classroom student leaders (min 1, max 2 per class) to assist with classroom moderation and discussion.
              </p>
            </div>
            
            <button
              onClick={() => setIsTeacherAppointModalOpen(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={13} /> Appoint Class Monitor
            </button>
          </div>

          <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-2xl flex items-start gap-3">
            <Users className="text-blue-600 shrink-0 mt-0.5" size={18} />
            <div className="text-xs text-blue-900 space-y-1">
              <p className="font-bold">Classroom Leadership Rule:</p>
              <p className="text-blue-800/80 leading-relaxed">
                Appointed class monitors automatically gain channel admin badges in their class study channels. You can assign up to two monitors per class.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Appointed Class Monitors</h3>
                <p className="text-[11px] text-slate-400 font-medium">Class monitors with channel moderation status</p>
              </div>
              <button
                onClick={fetchTeacherMonitors}
                className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw size={12} /> Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="p-4">Class</th>
                    <th className="p-4">Monitor Student</th>
                    <th className="p-4">Admission No</th>
                    <th className="p-4">Moderation Rights</th>
                    <th className="p-4">Appointed On</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isTeacherMonitorsLoading ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">Loading monitors...</td>
                    </tr>
                  ) : teacherClassMonitors.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        No class monitors appointed yet. Click "+ Appoint Class Monitor" to appoint student leaders.
                      </td>
                    </tr>
                  ) : (
                    teacherClassMonitors.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/50">
                        <td className="p-4 font-bold text-slate-900">{m.className}</td>
                        <td className="p-4 font-semibold text-slate-800 flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-bold">
                            {m.studentName ? m.studentName[0] : 'S'}
                          </span>
                          {m.studentName}
                        </td>
                        <td className="p-4 text-slate-600 font-mono text-[11px]">{m.admissionNo || '—'}</td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            Channel Admin
                          </span>
                        </td>
                        <td className="p-4 text-slate-400 text-[11px]">{new Date(m.createdAt).toLocaleDateString()}</td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => handleTeacherRevokeMonitor(m.id)}
                            className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Revoke Monitor Appointment"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal: Appoint Class Monitor */}
          {isTeacherAppointModalOpen && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-scale-in">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Appoint Class Monitor</h3>
                    <p className="text-[11px] text-slate-400">Classroom leader with automatic channel admin status</p>
                  </div>
                  <button
                    onClick={() => setIsTeacherAppointModalOpen(false)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleTeacherAppointMonitor} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Select Class *</label>
                    <select
                      required
                      value={appointClassId}
                      onChange={(e) => {
                        setAppointClassId(e.target.value);
                        setAppointStudentId('');
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
                    >
                      <option value="">-- Choose Class --</option>
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Select Student *</label>
                    <select
                      required
                      disabled={!appointClassId}
                      value={appointStudentId}
                      onChange={(e) => setAppointStudentId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600 disabled:opacity-50"
                    >
                      <option value="">-- Choose Student in Class --</option>
                      {students
                        .filter(s => !appointClassId || s.classId === appointClassId)
                        .map(s => (
                          <option key={s.id} value={s.id}>
                            {s.lastName}, {s.firstName} ({s.admissionNo || s.username})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-tight">
                    Notice: Each class can have up to 2 monitors. The appointed student will automatically receive channel admin privileges in class study channels.
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsTeacherAppointModalOpen(false)}
                      className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isAppointingMonitor || !appointClassId || !appointStudentId}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-sm cursor-pointer transition-all"
                    >
                      {isAppointingMonitor ? 'Appointing...' : 'Confirm Appointment'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab: TEACHER PROFILE & ACADEMIC ALLOCATIONS (READ-ONLY) */}
      {activeTab === 'profile' && (() => {
        const myProfileAssignments = assignments.filter(a => a.teacherId === user?.id || a.teacherId === user?.username);
        const filteredProfileAssignments = myProfileAssignments.filter(a => {
          const className = (a.className || classes.find(c => c.id === a.classId)?.name || '').toLowerCase();
          const subjectName = (a.subjectName || subjects.find(s => s.id === a.subjectId)?.name || '').toLowerCase();
          const subjectCode = (a.subjectCode || subjects.find(s => s.id === a.subjectId)?.code || '').toLowerCase();
          const q = profileSearchQuery.trim().toLowerCase();
          const matchesSearch = !q || className.includes(q) || subjectName.includes(q) || subjectCode.includes(q);
          const matchesClass = profileClassFilter === 'ALL' || a.classId === profileClassFilter;
          return matchesSearch && matchesClass;
        });
        const assignedClassIds = Array.from(new Set(myProfileAssignments.map(a => a.classId)));
        const assignedSubjectIds = Array.from(new Set(myProfileAssignments.map(a => a.subjectId)));

        return (
          <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-8 no-print animate-fade-in">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-200 pb-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Briefcase className="text-indigo-600" size={22} />
                  Teaching Profile & Academic Allocations
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  Official institutional teaching assignments. Class, stream, and subject allocations are assigned and managed directly by the School Administration.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl">
                  <ShieldCheck size={14} /> Official Roster (Read-Only)
                </span>
                <span className="text-xs font-bold px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl">
                  {myProfileAssignments.length} Allocation{myProfileAssignments.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            {/* Academic Policy Explainer Banner */}
            <div className="p-4 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-slate-50 border border-blue-100 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
                  <Lock size={18} />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">Centralized Academic Governance Policy</p>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Teaching allocations are provisioned and altered solely by School Administrators to maintain institutional integrity. Instructors have read-only access to their assigned classes and subjects. To modify or add allocations, please contact your School Administrator.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold bg-white/90 px-3.5 py-1.5 rounded-xl border border-blue-200/60 shadow-xs shrink-0">
                <span className="text-slate-700">Admin Managed</span>
                <span className="text-blue-400">➔</span>
                <span className="text-indigo-700">Teacher Profile</span>
                <span className="text-blue-400">➔</span>
                <span className="text-emerald-700">CBT Evaluation</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Instructor Profile Card */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-5 shadow-xs h-fit">
                <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-xl font-bold uppercase shadow-sm">
                    {user?.name?.[0] || 'T'}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{user?.name || 'Instructor'}</h3>
                    <p className="text-xs text-indigo-600 font-semibold">{user?.role || 'TEACHER'}</p>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">@{user?.username || user?.id}</p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-400 font-medium block text-[10px] uppercase">Institution / School</span>
                    <span className="text-slate-800 font-bold">{schoolSettings?.schoolName || 'Institution CBT System'}</span>
                  </div>
                  {user?.email && (
                    <div>
                      <span className="text-slate-400 font-medium block text-[10px] uppercase">Email Address</span>
                      <span className="text-slate-700 font-mono">{user.email}</span>
                    </div>
                  )}
                  {user?.phone && (
                    <div>
                      <span className="text-slate-400 font-medium block text-[10px] uppercase">Phone Number</span>
                      <span className="text-slate-700 font-mono">{user.phone}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-400 font-medium block text-[10px] uppercase">Current Academic Session</span>
                    <span className="text-slate-800 font-semibold">{schoolSettings?.currentSession || '2025/2026'} ({schoolSettings?.currentTerm || 'First Term'})</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium block text-[10px] uppercase">Database Source</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <ShieldCheck size={12} /> Supabase Cloud Database (Live)
                    </span>
                  </div>
                </div>

                {/* Allocation Metrics */}
                <div className="pt-3 border-t border-slate-100">
                  <span className="text-slate-400 font-bold block text-[10px] uppercase tracking-wider mb-2">
                    My Teaching Summary
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
                      <span className="block text-base font-bold text-slate-900">{myProfileAssignments.length}</span>
                      <span className="text-[9px] font-semibold text-slate-500 uppercase">Offerings</span>
                    </div>
                    <div className="p-2.5 bg-indigo-50/50 border border-indigo-100 rounded-xl">
                      <span className="block text-base font-bold text-indigo-700">{assignedClassIds.length}</span>
                      <span className="text-[9px] font-semibold text-indigo-600 uppercase">Classes</span>
                    </div>
                    <div className="p-2.5 bg-emerald-50/50 border border-emerald-100 rounded-xl">
                      <span className="block text-base font-bold text-emerald-700">{assignedSubjectIds.length}</span>
                      <span className="text-[9px] font-semibold text-emerald-600 uppercase">Subjects</span>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-2xl text-[11px] text-slate-600 space-y-1">
                  <p className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Lock size={12} className="text-indigo-600" />
                    CBT Scope Notice:
                  </p>
                  <p>When compiling questions, creating exam papers, managing student mock practices, or tracking class monitors, only these officially allocated classes and subjects are accessible.</p>
                </div>
              </div>

              {/* My Active Teaching Allocations Table (Read-Only) */}
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Layers className="text-indigo-600" size={16} />
                        My Active Teaching Allocations
                      </h3>
                      <p className="text-xs text-slate-500">
                        Official classes, streams, and curriculum subjects designated to your instructor account.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        fetchAssignments();
                        addToast('Synchronizing teaching allocations with Supabase...', 'info');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 bg-slate-50 hover:bg-indigo-50 border border-slate-200 rounded-xl transition-all cursor-pointer self-start sm:self-auto"
                      title="Refresh Allocations from Supabase"
                    >
                      <RefreshCw size={13} />
                      Refresh Live Roster
                    </button>
                  </div>

                  {/* Filter / Search Bar */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="relative">
                      <Search size={14} className="absolute left-3 top-3 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search class, subject, or code..."
                        value={profileSearchQuery}
                        onChange={(e) => setProfileSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-indigo-500"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Filter size={14} className="text-slate-400 shrink-0" />
                      <select
                        value={profileClassFilter}
                        onChange={(e) => setProfileClassFilter(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none focus:bg-white focus:border-indigo-500 cursor-pointer"
                      >
                        <option value="ALL">All Assigned Classes ({myProfileAssignments.length})</option>
                        {assignedClassIds.map(cId => {
                          const clsObj = classes.find(c => c.id === cId);
                          const count = myProfileAssignments.filter(a => a.classId === cId).length;
                          return (
                            <option key={cId} value={cId}>
                              {clsObj?.name || cId} ({count})
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>

                  <div className="border border-slate-100 rounded-2xl overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-500 border-b border-slate-100 text-[10px] uppercase font-bold tracking-wider">
                          <th className="p-3.5">Assigned Class</th>
                          <th className="p-3.5">Stream Scope</th>
                          <th className="p-3.5">Subject</th>
                          <th className="p-3.5">Subject Code</th>
                          <th className="p-3.5 text-right">Allocation Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {myProfileAssignments.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-8 text-center text-slate-400">
                              <div className="max-w-md mx-auto space-y-2">
                                <Layers size={28} className="mx-auto text-slate-300" />
                                <p className="font-semibold text-slate-700 text-sm">No Teaching Allocations Assigned</p>
                                <p className="text-xs text-slate-400">
                                  The school administration has not assigned any classes or subjects to your profile yet. Once the administrator designates your assignments in the Admin Console, they will appear here automatically.
                                </p>
                              </div>
                            </td>
                          </tr>
                        ) : filteredProfileAssignments.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="p-6 text-center text-slate-400 italic">
                              No allocations match your current search or filter criteria.
                            </td>
                          </tr>
                        ) : (
                          filteredProfileAssignments.map((a) => (
                            <tr key={a.id} className="hover:bg-slate-50/60 transition-colors">
                              <td className="p-3.5">
                                <span className="font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg">
                                  {a.className || classes.find(c => c.id === a.classId)?.name || 'Class'}
                                </span>
                              </td>
                              <td className="p-3.5">
                                {a.armId ? (
                                  <span className="font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded text-[11px]">
                                    Stream {arms.find(arm => arm.id === a.armId)?.name || a.armId}
                                  </span>
                                ) : (
                                  <span className="font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-[11px]">
                                    All Streams (General)
                                  </span>
                                )}
                              </td>
                              <td className="p-3.5">
                                <span className="font-semibold text-indigo-700">
                                  {a.subjectName || subjects.find(s => s.id === a.subjectId)?.name || 'Subject'}
                                </span>
                              </td>
                              <td className="p-3.5 text-slate-500 font-mono text-[11px]">
                                {a.subjectCode || subjects.find(s => s.id === a.subjectId)?.code || '—'}
                              </td>
                              <td className="p-3.5 text-right">
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                  <ShieldCheck size={12} /> Assigned by Admin
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Source: Supabase PostgreSQL `cbt_assignments` (Live)</span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <Lock size={11} /> Read-only institutional view
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* PRINT-ONLY EMBEDDABLE SHEET FOR CANDIDATE SLIP */}
      {printableResultSlip && (
        <PrintableCandidateSlips
          slips={[printableResultSlip]}
          schoolSettings={schoolSettings}
          subjectName={subjects.find(s => s.id === printableResultSlip.exam?.subjectId)?.name}
          className={classes.find(c => c.id === printableResultSlip.exam?.classId)?.name}
        />
      )}

      {/* PRINT-ONLY EMBEDDABLE SHEET FOR BULK RESULTS */}
      {printableBulkResults && (
        <PrintableCandidateSlips
          slips={printableBulkResults}
          schoolSettings={schoolSettings}
          subjectName={subjects.find(s => s.id === printableBulkResults[0]?.exam?.subjectId)?.name}
          className={classes.find(c => c.id === printableBulkResults[0]?.exam?.classId)?.name}
        />
      )}

      {/* PRINT-ONLY EMBEDDABLE INSTITUTIONAL SCORE LEDGER BROAD SHEET */}
      {printableResultLedger && (
        <PrintableResultLedger
          exam={printableResultLedger.exam}
          schoolSettings={schoolSettings}
          records={printableResultLedger.records}
          stats={printableResultLedger.stats}
          subjectName={subjects.find(s => s.id === printableResultLedger.exam?.subjectId)?.name}
          className={classes.find(c => c.id === printableResultLedger.exam?.classId)?.name}
        />
      )}

      {/* MODAL: Individual Question Editor */}
      {isQuestionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm no-print">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden p-6 relative">
            <h3 className="text-base font-bold text-slate-900 mb-4 border-b pb-2">
              {questionForm.id ? 'Modify Question Profile' : 'Configure New Question'}
            </h3>

            <form onSubmit={handleSaveQuestion} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Subject Link</label>
                  <select
                    value={questionForm.subjectId}
                    onChange={(e) => setQuestionForm(prev => ({ ...prev, subjectId: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white"
                  >
                    {mySubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Question Format Type</label>
                  <select
                    value={questionForm.type}
                    onChange={(e) => setQuestionForm(prev => ({ ...prev, type: e.target.value as any }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white cursor-pointer"
                  >
                    <option value="MULTIPLE_CHOICE">Multiple Choice (A,B,C,D)</option>
                    <option value="TRUE_FALSE">True / False</option>
                    <option value="FILL_IN_THE_BLANK">Fill-in-the-blank</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-150">
                <div className="space-y-0.5">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Target Class</label>
                  <select
                    value={questionForm.classId}
                    onChange={(e) => setQuestionForm(prev => ({ ...prev, classId: e.target.value }))}
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="">No Class (General)</option>
                    {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="space-y-0.5">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Term Folder</label>
                  <select
                    value={questionForm.term}
                    onChange={(e) => setQuestionForm(prev => ({ ...prev, term: e.target.value }))}
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="">No Term (General)</option>
                    <option value="First Term">First Term</option>
                    <option value="Second Term">Second Term</option>
                    <option value="Third Term">Third Term</option>
                  </select>
                </div>

                <div className="space-y-0.5">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Academic Session</label>
                  <input
                    type="text"
                    placeholder="e.g. 2025/2026"
                    value={questionForm.session}
                    onChange={(e) => setQuestionForm(prev => ({ ...prev, session: e.target.value }))}
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Question Content (Rich Text & Math)</label>
                <CbtRichTextEditor
                  mode="TEACHER"
                  value={questionForm.content}
                  onChange={(val: any) => setQuestionForm(prev => ({ ...prev, content: typeof val === 'string' ? val : (val?.html ?? '') }))}
                  placeholder="Compose question prompt. Use Math Assistant to insert LaTeX equations ($E=mc^2$, \frac{a}{b}), tables, or lists..."
                  minHeight="140px"
                />
              </div>

              {questionForm.type === 'MULTIPLE_CHOICE' && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-150 space-y-3">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Define Options:</p>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Option A"
                      required
                      value={questionForm.optionA}
                      onChange={(e) => setQuestionForm(prev => ({ ...prev, optionA: e.target.value }))}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Option B"
                      required
                      value={questionForm.optionB}
                      onChange={(e) => setQuestionForm(prev => ({ ...prev, optionB: e.target.value }))}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Option C"
                      required
                      value={questionForm.optionC}
                      onChange={(e) => setQuestionForm(prev => ({ ...prev, optionC: e.target.value }))}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Option D"
                      required
                      value={questionForm.optionD}
                      onChange={(e) => setQuestionForm(prev => ({ ...prev, optionD: e.target.value }))}
                      className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Correct Answer Code</label>
                  {questionForm.type === 'TRUE_FALSE' ? (
                    <select
                      value={questionForm.correctAnswer}
                      onChange={(e) => setQuestionForm(prev => ({ ...prev, correctAnswer: e.target.value }))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    >
                      <option value="TRUE">TRUE</option>
                      <option value="FALSE">FALSE</option>
                    </select>
                  ) : questionForm.type === 'FILL_IN_THE_BLANK' ? (
                    <input
                      type="text"
                      required
                      placeholder="Correct Value (e.g. 12)"
                      value={questionForm.correctAnswer}
                      onChange={(e) => setQuestionForm(prev => ({ ...prev, correctAnswer: e.target.value }))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  ) : (
                    <select
                      value={questionForm.correctAnswer}
                      onChange={(e) => setQuestionForm(prev => ({ ...prev, correctAnswer: e.target.value }))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none cursor-pointer"
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Award Marks</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={questionForm.marks}
                    onChange={(e) => setQuestionForm(prev => ({ ...prev, marks: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Topic / Area</label>
                  <input
                    type="text"
                    placeholder="e.g. Equations"
                    value={questionForm.topic}
                    onChange={(e) => setQuestionForm(prev => ({ ...prev, topic: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Explanation / Resolution Walkthrough</label>
                <CbtRichTextEditor
                  mode="COMPACT"
                  value={questionForm.explanation}
                  onChange={(val: any) => setQuestionForm(prev => ({ ...prev, explanation: typeof val === 'string' ? val : (val?.html ?? '') }))}
                  placeholder="e.g. Subtracting 10 from 30 yields 20 ($2x=20$), then dividing by 2 yields $x=10$."
                  minHeight="80px"
                  showCounts={false}
                />
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsQuestionModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#2563EB] rounded-xl cursor-pointer"
                >
                  Save Question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Exam Builders linking questions */}
      {isExamModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm no-print">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden p-6 relative flex flex-col max-h-[92vh]">
            <h3 className="text-base font-bold text-slate-900 mb-4 border-b pb-2 shrink-0">
              {examForm.id ? 'Modify Scheduled Exam' : 'Build Examination Paper'}
            </h3>

            <form onSubmit={handleSaveExam} className="space-y-4 overflow-y-auto flex-1 pr-1 pb-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Examination Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SS3 First Term Physics Midterm"
                    value={examForm.title}
                    onChange={(e) => setExamForm(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Passing grade (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={examForm.passMark}
                    onChange={(e) => setExamForm(prev => ({ ...prev, passMark: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Subject register</label>
                  <select
                    value={examForm.subjectId}
                    onChange={(e) => setExamForm(prev => ({ ...prev, subjectId: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none cursor-pointer"
                  >
                    {mySubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Target class folder</label>
                  <select
                    value={examForm.classId}
                    onChange={(e) => setExamForm(prev => ({ ...prev, classId: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none cursor-pointer"
                  >
                    {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Stream / Arm Scope</label>
                  <select
                    value={examForm.armId || 'ALL'}
                    onChange={(e) => setExamForm(prev => ({ ...prev, armId: e.target.value }))}
                    className="w-full px-3 py-2 bg-indigo-50/70 border border-indigo-200 text-indigo-900 rounded-xl text-xs font-semibold outline-none cursor-pointer"
                  >
                    <option value="ALL">All Streams (General Exam)</option>
                    {arms.map(a => (
                      <option key={a.id} value={a.id}>Stream {a.name} Only</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                      <Lock size={11} className="text-amber-600" /> Academic Session
                    </label>
                    <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200/60 px-1.5 py-0.5 rounded">
                      Locked to School
                    </span>
                  </div>
                  <div className="w-full px-3 py-2 bg-slate-100/90 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 select-none flex items-center justify-between cursor-not-allowed">
                    <span>{schoolSettings?.currentSession || examForm.session || '2025/2026'}</span>
                    <Lock size={12} className="text-slate-400" />
                  </div>
                  <p className="text-[9px] text-slate-400">Inherited automatically from School Settings</p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                      <Lock size={11} className="text-amber-600" /> Academic Term
                    </label>
                    <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200/60 px-1.5 py-0.5 rounded">
                      Locked to School
                    </span>
                  </div>
                  <div className="w-full px-3 py-2 bg-slate-100/90 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 select-none flex items-center justify-between cursor-not-allowed">
                    <span>{schoolSettings?.currentTerm || examForm.term || '1st Term'}</span>
                    <Lock size={12} className="text-slate-400" />
                  </div>
                  <p className="text-[9px] text-slate-400">Inherited automatically from School Settings</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Duration (Minutes)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={examForm.duration}
                    onChange={(e) => setExamForm(prev => ({ ...prev, duration: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>

                <div className="space-y-1 col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Publish Status</label>
                  <button
                    type="button"
                    onClick={() => setExamForm(prev => ({ ...prev, isPublished: !prev.isPublished }))}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-between cursor-pointer ${
                      examForm.isPublished 
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800' 
                        : 'bg-slate-100 border-slate-300 text-slate-600'
                    }`}
                  >
                    <span>{examForm.isPublished ? '✓ Published (Ready for Admin Approval)' : 'Unpublished (Draft)'}</span>
                    <span className="text-[10px] uppercase underline">{examForm.isPublished ? 'Toggle Draft' : 'Publish'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Exam Instructions & Candidate Guidelines</label>
                <CbtRichTextEditor
                  mode="COMPACT"
                  value={examForm.instructions || ''}
                  onChange={(val: any) => setExamForm(prev => ({ ...prev, instructions: typeof val === 'string' ? val : (val?.html ?? '') }))}
                  placeholder="Enter candidate instructions (e.g. Read questions carefully, attempt compulsory questions, reference formula notes)..."
                  minHeight="90px"
                  showCounts={false}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-150">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Calculator Restriction</label>
                  <select
                    value={examForm.allowCalculator}
                    onChange={(e) => setExamForm(prev => ({ ...prev, allowCalculator: e.target.value as any }))}
                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="none">No calculator allowed</option>
                    <option value="normal">Normal hardware layout</option>
                    <option value="scientific">Scientific Advanced keypad</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Security constraints</label>
                  <button
                    type="button"
                    onClick={() => setExamForm(prev => ({ ...prev, enforceFullScreen: !prev.enforceFullScreen }))}
                    className="flex items-center gap-1.5 text-xs font-semibold mt-1 cursor-pointer"
                  >
                    {examForm.enforceFullScreen ? <CheckCircle className="text-blue-600" size={16} /> : <AlertCircle size={16} />}
                    Enforce fullscreen mode locks
                  </button>
                </div>
              </div>

              {/* Candidate Result & Review Configuration (Managed by Subject Teacher) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block">Candidate Result Release</label>
                  <button
                    type="button"
                    onClick={() => setExamForm(prev => ({ ...prev, releaseResultsImmediately: !prev.releaseResultsImmediately }))}
                    className="flex items-center gap-2 mt-1 cursor-pointer text-slate-700 text-left"
                  >
                    {examForm.releaseResultsImmediately ? <ToggleRight size={24} className="text-[#2563EB] shrink-0" /> : <ToggleLeft size={24} className="text-slate-400 shrink-0" />}
                    <span className="text-[11px] leading-snug">
                      {examForm.releaseResultsImmediately 
                        ? 'Release results immediately upon exam completion' 
                        : 'Hold results (No score notification until manually released)'}
                    </span>
                  </button>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-700 uppercase tracking-wider block">Review Missed Answers</label>
                  <button
                    type="button"
                    onClick={() => setExamForm(prev => ({ ...prev, allowReviewMissedAnswers: !prev.allowReviewMissedAnswers }))}
                    className="flex items-center gap-2 mt-1 cursor-pointer text-slate-700 text-left"
                  >
                    {examForm.allowReviewMissedAnswers ? <ToggleRight size={24} className="text-[#2563EB] shrink-0" /> : <ToggleLeft size={24} className="text-slate-400 shrink-0" />}
                    <span className="text-[11px] leading-snug">
                      {examForm.allowReviewMissedAnswers 
                        ? 'Allow students to review missed answers & explanations' 
                        : 'Do not allow review of missed answers'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Comprehensive Theory & Hybrid Configuration Module */}
              <div className="border border-indigo-150 rounded-2xl bg-gradient-to-b from-indigo-50/30 to-white p-4 space-y-4 shadow-xs">
                <TheoryExamBuilder
                  examType={examForm.examType}
                  onExamTypeChange={(type) => setExamForm(prev => ({ 
                    ...prev, 
                    examType: type,
                    totalObjectiveMarks: type === 'THEORY_ONLY' ? 0 : (prev.totalObjectiveMarks || prev.questionIds.length || 0),
                    totalTheoryMarks: type === 'OBJECTIVE_ONLY' ? 0 : (prev.totalTheoryMarks || prev.theoryConfig?.totalTheoryMarks || 0)
                  }))}
                  totalObjectiveMarks={examForm.totalObjectiveMarks !== undefined ? examForm.totalObjectiveMarks : examForm.questionIds.length}
                  onTotalObjectiveMarksChange={(marks) => setExamForm(prev => ({ ...prev, totalObjectiveMarks: marks }))}
                  totalTheoryMarks={examForm.totalTheoryMarks !== undefined ? examForm.totalTheoryMarks : (examForm.theoryConfig?.totalTheoryMarks || 0)}
                  onTotalTheoryMarksChange={(marks) => setExamForm(prev => ({ 
                    ...prev, 
                    totalTheoryMarks: marks,
                    theoryConfig: { ...(prev.theoryConfig || { totalTheoryMarks: 0, requiredQuestionsCount: 1, totalQuestionsToAnswer: 1, questions: [] }), totalTheoryMarks: marks }
                  }))}
                  theoryConfig={examForm.theoryConfig || { totalTheoryMarks: 0, requiredQuestionsCount: 1, totalQuestionsToAnswer: 1, questions: [] }}
                  onTheoryConfigChange={(config) => setExamForm(prev => ({ 
                    ...prev, 
                    theoryConfig: config,
                    totalTheoryMarks: config.totalTheoryMarks 
                  }))}
                  objectiveQuestionCount={examForm.questionIds.length}
                />
              </div>

              {/* Linked Questions with Topic, Session & Term Curricular Filtering (Objective Section) */}
              {examForm.examType !== 'THEORY_ONLY' && (() => {
                const subjQs = questions.filter(q => !examForm.subjectId || q.subjectId === examForm.subjectId);
                
                // Get unique topics, sessions, and terms present in the subject's question bank
                const availableTopics = Array.from(new Set(subjQs.map(q => q.topic).filter(Boolean))) as string[];
                const availableSessions = Array.from(new Set([
                  examForm.session || schoolSettings?.currentSession || '2025/2026',
                  ...subjQs.map(q => q.session).filter(Boolean)
                ])) as string[];
                const availableTerms = ['First Term', 'Second Term', 'Third Term'];

                const targetExamSession = examForm.session || schoolSettings?.currentSession || '2025/2026';
                const targetExamTerm = examForm.term || schoolSettings?.currentTerm || 'First Term';

                // Curricular filtering
                const filteredExamQuestions = subjQs.filter(q => {
                  const qSess = q.session || targetExamSession;
                  const qTerm = q.term || targetExamTerm;

                  if (examQuestionFilterSession !== 'ALL' && qSess !== examQuestionFilterSession) {
                    return false;
                  }
                  if (examQuestionFilterTerm !== 'ALL' && qTerm !== examQuestionFilterTerm) {
                    return false;
                  }
                  if (examQuestionFilterTopic !== 'ALL' && q.topic !== examQuestionFilterTopic) {
                    return false;
                  }
                  if (examQuestionSearch.trim()) {
                    const s = examQuestionSearch.toLowerCase();
                    const inContent = q.content && q.content.toLowerCase().includes(s);
                    const inTopic = q.topic && q.topic.toLowerCase().includes(s);
                    if (!inContent && !inTopic) return false;
                  }
                  return true;
                });

                const filteredIds = filteredExamQuestions.map(q => q.id);
                const allFilteredSelected = filteredIds.length > 0 && filteredIds.every(id => examForm.questionIds.includes(id));
                const isFilteredToCurrentPeriod = examQuestionFilterSession === targetExamSession && examQuestionFilterTerm === targetExamTerm;

                // Check how many currently selected questions originate from an outside term/session
                const crossPeriodSelectedCount = examForm.questionIds.filter(id => {
                  const q = questions.find(item => item.id === id);
                  if (!q) return false;
                  const qSess = q.session || targetExamSession;
                  const qTerm = q.term || targetExamTerm;
                  return qSess !== targetExamSession || qTerm !== targetExamTerm;
                }).length;

                return (
                  <div className="space-y-2.5 p-3 border border-slate-200 rounded-xl bg-slate-50/50">
                    <div className="flex justify-between items-center select-none">
                      <div>
                        <label className="text-[11px] font-bold text-slate-800 uppercase flex items-center gap-1.5">
                          <Filter size={13} className="text-blue-600" />
                          Curricular Question Filter & Bank Selection
                        </label>
                        <p className="text-[10px] text-slate-500">
                          {examForm.questionIds.length} Total Questions Linked 
                          {crossPeriodSelectedCount > 0 && (
                            <span className="ml-1 text-amber-700 font-bold">({crossPeriodSelectedCount} intentionally from outside term/session)</span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {filteredIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (allFilteredSelected) {
                                setExamForm(prev => ({
                                  ...prev,
                                  questionIds: prev.questionIds.filter(id => !filteredIds.includes(id))
                                }));
                              } else {
                                setExamForm(prev => ({
                                  ...prev,
                                  questionIds: Array.from(new Set([...prev.questionIds, ...filteredIds]))
                                }));
                              }
                            }}
                            className="text-[10px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer bg-blue-50 border border-blue-200 px-2 py-0.5 rounded"
                          >
                            {allFilteredSelected ? <Square size={11} /> : <CheckSquare size={11} />}
                            {allFilteredSelected ? 'Deselect Filtered' : `Select Filtered (${filteredIds.length})`}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Filter controls row */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2 bg-white p-2.5 rounded-xl border border-slate-200">
                      <div className="space-y-0.5">
                        <label className="text-[9px] font-bold text-slate-500 uppercase">Filter Session</label>
                        <select
                          value={examQuestionFilterSession}
                          onChange={(e) => setExamQuestionFilterSession(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-semibold outline-none cursor-pointer"
                        >
                          <option value={targetExamSession}>Current Exam ({targetExamSession})</option>
                          <option value="ALL">All Academic Sessions</option>
                          {availableSessions.filter(s => s !== targetExamSession).map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-0.5">
                        <label className="text-[9px] font-bold text-slate-500 uppercase">Filter Term</label>
                        <select
                          value={examQuestionFilterTerm}
                          onChange={(e) => setExamQuestionFilterTerm(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-semibold outline-none cursor-pointer"
                        >
                          <option value={targetExamTerm}>Current Exam ({targetExamTerm})</option>
                          <option value="ALL">All Terms (Any)</option>
                          {availableTerms.filter(t => t !== targetExamTerm).map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-0.5">
                        <label className="text-[9px] font-bold text-slate-500 uppercase">Filter Topic</label>
                        <select
                          value={examQuestionFilterTopic}
                          onChange={(e) => setExamQuestionFilterTopic(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-semibold outline-none cursor-pointer"
                        >
                          <option value="ALL">All Topics ({availableTopics.length})</option>
                          {availableTopics.map(top => (
                            <option key={top} value={top}>{top}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-0.5">
                        <label className="text-[9px] font-bold text-slate-500 uppercase">Search Questions</label>
                        <input
                          type="text"
                          placeholder="Search content/topic..."
                          value={examQuestionSearch}
                          onChange={(e) => setExamQuestionSearch(e.target.value)}
                          className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs outline-none"
                        />
                      </div>
                    </div>

                    {/* Curricular Protection Advisory */}
                    {isFilteredToCurrentPeriod ? (
                      <div className="flex items-center gap-2 p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-[10px] text-emerald-800">
                        <CheckCircle size={14} className="shrink-0 text-emerald-600" />
                        <span>
                          <b>Curricular Protection Active:</b> Displaying questions strictly taught in <b>{targetExamTerm} ({targetExamSession})</b>. Questions from previous terms/sessions are shielded to prevent accidental addition.
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 p-2 bg-amber-50 border border-amber-200 rounded-lg text-[10px] text-amber-900">
                        <ShieldAlert size={14} className="shrink-0 text-amber-600" />
                        <span>
                          <b>Cross-Curricular Mode Active:</b> You have adjusted the filter to browse outside terms/sessions. Any question you select from another period will be added <b>intentionally</b>.
                        </span>
                      </div>
                    )}

                    {/* Question items list */}
                    <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 text-xs">
                      {filteredExamQuestions.length === 0 ? (
                        <div className="p-4 text-center text-slate-400 text-xs font-medium bg-white rounded-xl border border-slate-200">
                          No questions match this subject, term ({examQuestionFilterTerm}), and session ({examQuestionFilterSession}) filter.
                          <div className="mt-1 text-[10px] text-slate-500">Adjust the filters above if you want to intentionally select questions from other terms.</div>
                        </div>
                      ) : (
                        filteredExamQuestions.map((q) => {
                          const isSelected = examForm.questionIds.includes(q.id);
                          const qSess = q.session || targetExamSession;
                          const qTerm = q.term || targetExamTerm;
                          const isDifferentPeriod = qSess !== targetExamSession || qTerm !== targetExamTerm;

                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => handleSelectQuestionForExam(q.id)}
                              className={`w-full text-left p-2.5 border rounded-xl flex gap-3 items-start cursor-pointer transition-colors ${
                                isSelected 
                                  ? isDifferentPeriod 
                                    ? 'bg-amber-50/70 border-amber-300 text-slate-800' 
                                    : 'bg-blue-50 border-blue-200 text-slate-800' 
                                  : 'bg-white hover:bg-slate-50 text-slate-600'
                              }`}
                            >
                              <span className={`w-4 h-4 rounded mt-0.5 border flex items-center justify-center font-bold text-[10px] ${
                                isSelected 
                                  ? isDifferentPeriod 
                                    ? 'bg-amber-600 border-amber-600 text-white' 
                                    : 'bg-[#2563EB] border-[#2563EB] text-white' 
                                  : 'bg-slate-50 text-transparent'
                              }`}>
                                ✓
                              </span>
                              <div className="flex-1">
                                <RichTextDisplay content={q.content} className="font-semibold line-clamp-2" />
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                    Topic: {q.topic || 'General'}
                                  </span>
                                  <span className="text-[9px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                                    {qTerm} • {qSess}
                                  </span>
                                  {isDifferentPeriod && (
                                    <span className="text-[9px] font-extrabold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded">
                                      ⚠️ Previous/Cross Term (Intentional)
                                    </span>
                                  )}
                                  <span className="text-[9px] text-slate-400 font-mono ml-auto">
                                    Marks: {q.marks} • {q.difficulty}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="flex gap-2 justify-end pt-3 border-t shrink-0">
                <button
                  type="button"
                  onClick={() => setIsExamModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#2563EB] rounded-xl cursor-pointer"
                >
                  Save Exam Paper
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: AI Question Generator */}
      <AiQuestionGeneratorModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        subjects={mySubjects.length > 0 ? mySubjects : subjects}
        classes={myClasses.length > 0 ? myClasses : classes}
        initialClassId={browseClassId || myClasses[0]?.id || classes[0]?.id || ''}
        initialSubjectId={browseSubjectId || mySubjects[0]?.id || subjects[0]?.id || ''}
        currentSession={browseSession || schoolSettings?.currentSession || '2025/2026'}
        currentTerm={browseTerm || schoolSettings?.currentTerm || 'First Term'}
        token={token || ''}
        addToast={addToast}
        onQuestionsSaved={() => {
          fetchQuestions();
        }}
      />

      {/* Dedicated Drag-and-Drop Bulk Question Import Modal */}
      <QuestionBulkImportModal
        isOpen={isBulkImportModalOpen}
        onClose={() => setIsBulkImportModalOpen(false)}
        onSuccess={() => {
          fetchQuestions();
        }}
        subjects={mySubjects}
        classes={myClasses}
        currentSession={schoolSettings?.currentSession || '2025/2026'}
        currentTerm={schoolSettings?.currentTerm || 'First Term'}
        token={token || ''}
        userRole={user?.role === 'ADMIN' ? 'ADMIN' : 'TEACHER'}
        teacherAssignedSubjectIds={mySubjectIds}
        addToast={addToast}
      />

      {/* Dedicated Results Release Modal */}
      {releaseModalExam && (
        <ResultReleaseModal
          isOpen={Boolean(releaseModalExam)}
          onClose={() => setReleaseModalExam(null)}
          exam={releaseModalExam}
          results={results}
          students={students}
          token={token}
          onSuccess={() => {
            fetchExams();
            fetchResultsAndStudents();
          }}
          addToast={addToast}
        />
      )}

      {/* Live Invigilation Monitor Modal */}
      <LiveInvigilationModal
        isOpen={Boolean(liveMonitorExam)}
        onClose={() => setLiveMonitorExam(null)}
        examId={liveMonitorExam?.id || null}
        examTitle={liveMonitorExam?.title}
        token={token}
        rolePrefix="teacher"
        addToast={addToast}
      />

      {/* Compact Printable Exam Question Paper & Marking Scheme Modal */}
      <PrintableExamPaperModal
        isOpen={Boolean(printablePaperExam)}
        onClose={() => setPrintablePaperExam(null)}
        examId={printablePaperExam?.id || null}
        rolePrefix="teacher"
        token={token}
        schoolSettings={schoolSettings}
        addToast={addToast}
      />

    </DashboardLayout>
  );
}
