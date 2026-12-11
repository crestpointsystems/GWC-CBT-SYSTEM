/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../store';
import { ExamType, SchoolSetting, TheoryConfig } from '../../types';
import { 
  Users, BookOpen, Layers, ShieldCheck, Settings, Download, Upload, 
  Trash2, Plus, Search, RefreshCw, Key, HelpCircle, ToggleLeft, ToggleRight, FileText,
  Cloud, CloudOff, Database, AlertTriangle, CheckCircle2, Copy, Printer, Award,
  CheckSquare, Square, FileSpreadsheet, Percent, BarChart3, Filter,
  Eye, EyeOff, RotateCcw, Lock, Unlock, Shuffle, ShieldAlert, Send, UserCheck, X, Radio,
  Edit3, Wand2, Bell
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import PrintableResultLedger from '../../components/PrintableResultLedger';
import PrintableCandidateSlips from '../../components/PrintableCandidateSlips';
import QuestionBulkImportModal from '../../components/QuestionBulkImportModal';
import ResultReleaseModal from '../results/ResultReleaseModal';
import LiveInvigilationModal from '../exam/LiveInvigilationModal';
import PrintableExamPaperModal from '../../components/PrintableExamPaperModal';
import RichTextDisplay from '../../components/common/RichTextDisplay';
import TheoryExamBuilder from '../teacher/TheoryExamBuilder';
import AdminAnnouncementsSection from './AdminAnnouncementsSection';

function normalizeTermKey(val?: string | null): string {
  const s = String(val || '').trim().toLowerCase();
  if (!s) return '';
  if (s === '1st term' || s === 'first term' || s === 'first' || s === '1') return 'first term';
  if (s === '2nd term' || s === 'second term' || s === 'second' || s === '2') return 'second term';
  if (s === '3rd term' || s === 'third term' || s === 'third' || s === '3') return 'third term';
  return s;
}

export default function AdminPanel() {
  const { 
    user, token, schoolSettings, updateSchoolSettings, classes, subjects, arms, fetchMetadata, addToast,
    isSupabaseConnected, lastSyncedTime, activeTab, setActiveTab
  } = useApp();

  const [releaseModalExam, setReleaseModalExam] = useState<any | null>(null);
  const [liveMonitorExam, setLiveMonitorExam] = useState<any | null>(null);
  const [printablePaperExam, setPrintablePaperExam] = useState<any | null>(null);
  const [printablePaperExamIds, setPrintablePaperExamIds] = useState<string[] | null>(null);
  const [printableMockExam, setPrintableMockExam] = useState<any | null>(null);
  const [printableMockBatch, setPrintableMockBatch] = useState<any[] | null>(null);
  const [selectedExamIdsForPrint, setSelectedExamIdsForPrint] = useState<string[]>([]);

  useEffect(() => {
    const adminTabs = ['overview', 'structure', 'assignments', 'groups', 'monitors', 'mockExams', 'exams', 'questions', 'results', 'users', 'announcements', 'imports', 'settings', 'logs'];
    if (!adminTabs.includes(activeTab)) {
      setActiveTab('overview');
    }
  }, [activeTab]);

  // Question Bank Admin Management States
  const [isQuestionBulkImportModalOpen, setIsQuestionBulkImportModalOpen] = useState(false);
  const [selectedAdminQIds, setSelectedAdminQIds] = useState<string[]>([]);
  const [adminQSearch, setAdminQSearch] = useState('');
  const [adminQSubjectFilter, setAdminQSubjectFilter] = useState('ALL');
  const [adminQClassFilter, setAdminQClassFilter] = useState('ALL');
  const [adminQSessionFilter, setAdminQSessionFilter] = useState('ALL');
  const [adminQTermFilter, setAdminQTermFilter] = useState('ALL');
  const [isDeletingAdminQs, setIsDeletingAdminQs] = useState(false);
  const [adminExamQSessionFilter, setAdminExamQSessionFilter] = useState('ALL');
  const [adminExamQTermFilter, setAdminExamQTermFilter] = useState('ALL');
  const [adminExamQClassFilter, setAdminExamQClassFilter] = useState('ALL');
  const [adminExamQTopicFilter, setAdminExamQTopicFilter] = useState('ALL');
  const [adminExamQTypeFilter, setAdminExamQTypeFilter] = useState('ALL');
  const [adminExamQSearch, setAdminExamQSearch] = useState('');
  const [adminExamQIncludeAllSubjects, setAdminExamQIncludeAllSubjects] = useState(false);
  const [adminExamAutoPickCount, setAdminExamAutoPickCount] = useState('20');

  // Cache/Data lists
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [supabaseDiagnostic, setSupabaseDiagnostic] = useState<any>(null);
  const [isTestingSupabase, setIsTestingSupabase] = useState(false);
  const [supabaseFormUrl, setSupabaseFormUrl] = useState('');
  const [supabaseFormKey, setSupabaseFormKey] = useState('');
  const [isConfiguringSupabase, setIsConfiguringSupabase] = useState(false);
  const [isSyncingSupabase, setIsSyncingSupabase] = useState(false);

  // Results & Printing states
  const [results, setResults] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [selectedResultExamId, setSelectedResultExamId] = useState('');
  const [resultSearchQuery, setResultSearchQuery] = useState('');
  const [resultClassFilter, setResultClassFilter] = useState('');
  const [printableResultSlip, setPrintableResultSlip] = useState<any | null>(null);
  const [printableBulkResults, setPrintableBulkResults] = useState<any[] | null>(null);
  const [printableResultLedger, setPrintableResultLedger] = useState<any | null>(null);

  const runSupabaseDiagnostic = async () => {
    setIsTestingSupabase(true);
    setSupabaseDiagnostic(null);
    try {
      const res = await fetch('/api/admin/supabase/status', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setSupabaseDiagnostic(data);
      if (data.success) {
        addToast('Supabase PostgreSQL database connection verified successfully!', 'success');
      } else {
        addToast(data.message || 'Supabase database test failed.', 'error');
      }
    } catch (err: any) {
      setSupabaseDiagnostic({ success: false, message: err.message || 'Network error running Supabase test' });
      addToast('Error running Supabase connection diagnostic', 'error');
    } finally {
      setIsTestingSupabase(false);
    }
  };

  const handleConfigureSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseFormUrl.trim() || !supabaseFormKey.trim()) {
      addToast('Please enter both Supabase Project URL and Service Role Key', 'warning');
      return;
    }
    setIsConfiguringSupabase(true);
    try {
      const res = await fetch('/api/admin/supabase/configure', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ url: supabaseFormUrl, key: supabaseFormKey })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast(data.message || 'Supabase connected and synced successfully!', 'success');
        setSupabaseFormUrl('');
        setSupabaseFormKey('');
        await runSupabaseDiagnostic();
        fetchMetadata();
      } else {
        addToast(data.message || data.error || 'Failed to connect Supabase', 'error');
      }
    } catch (err: any) {
      addToast(err?.message || 'Error connecting to Supabase', 'error');
    } finally {
      setIsConfiguringSupabase(false);
    }
  };

  const handleSyncSupabase = async () => {
    setIsSyncingSupabase(true);
    try {
      const res = await fetch('/api/admin/supabase/sync', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        addToast(data.message || 'Tables synchronized to Supabase PostgreSQL!', 'success');
        await runSupabaseDiagnostic();
      } else {
        addToast(data.error || 'Failed to sync to Supabase', 'error');
      }
    } catch (err: any) {
      addToast(err?.message || 'Error syncing to Supabase', 'error');
    } finally {
      setIsSyncingSupabase(false);
    }
  };

  // Forms states
  const [classFormName, setClassFormName] = useState('');
  const [armFormName, setArmFormName] = useState('');
  const [subjectFormName, setSubjectFormName] = useState('');
  const [subjectFormCode, setSubjectFormCode] = useState('');

  // User CRUD Form States
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [userForm, setUserForm] = useState({
    id: '',
    username: '',
    password: '',
    role: 'STUDENT',
    firstName: '',
    lastName: '',
    otherName: '',
    email: '',
    phone: '',
    admissionNo: '',
    classId: '',
    armId: '',
    parentPhone: ''
  });

  // Settings states
  const [schoolSettingsForm, setSchoolSettingsForm] = useState<SchoolSetting>({
    schoolName: '',
    schoolLogo: '',
    currentSession: '',
    currentTerm: 'First Term',
    address: '',
    passMark: 50,
    allowScientificCalc: true,
    releaseResultsImmediately: true,
    allowReviewMissedAnswers: true,
    examActivationPasswordConfigured: false
  });

  // Retake Authorization states
  const [isRetakeModalOpen, setIsRetakeModalOpen] = useState(false);
  const [retakeRecord, setRetakeRecord] = useState<any | null>(null);
  const [retakeExam, setRetakeExam] = useState<any | null>(null);
  const [retakeStudent, setRetakeStudent] = useState<any | null>(null);
  const [retakeQuestionIds, setRetakeQuestionIds] = useState<string[]>([]);
  const [retakeChangeQuestions, setRetakeChangeQuestions] = useState(false);
  const [retakeResetToken, setRetakeResetToken] = useState(true);
  const [isSubmittingRetake, setIsSubmittingRetake] = useState(false);

  // Malpractice decision states
  const [isMalpracticeModalOpen, setIsMalpracticeModalOpen] = useState(false);
  const [selectedMalpracticeResult, setSelectedMalpracticeResult] = useState<any | null>(null);
  const [malpracticeDecisionChoice, setMalpracticeDecisionChoice] = useState<'FAILED' | 'RESEAT_ALLOWED'>('FAILED');
  const [malpracticeNotes, setMalpracticeNotes] = useState('');
  const [isSubmittingMalpractice, setIsSubmittingMalpractice] = useState(false);

  // Assignments states
  const [assignments, setAssignments] = useState<any[]>([]);
  const [selectedAssignTeacher, setSelectedAssignTeacher] = useState('');
  const [selectedAssignClasses, setSelectedAssignClasses] = useState<string[]>([]);
  const [selectedAssignArm, setSelectedAssignArm] = useState('ALL');
  const [selectedAssignSubjects, setSelectedAssignSubjects] = useState<string[]>([]);

  // Class Curriculum Allocations (School -> Class -> Subject)
  const [classSubjects, setClassSubjects] = useState<Array<{ id: string; classId: string; className: string; armId?: string | null; armName?: string | null; isGeneral?: boolean; subjectId: string; subjectName: string; subjectCode?: string }>>([]);
  const [selectedCurriculumClass, setSelectedCurriculumClass] = useState('');
  const [selectedCurriculumArm, setSelectedCurriculumArm] = useState('ALL');
  const [selectedCurriculumSubjects, setSelectedCurriculumSubjects] = useState<string[]>([]);
  const [isAllocatingCurriculum, setIsAllocatingCurriculum] = useState(false);

  // Profile Assignment states (for Teacher Profile modal)
  const [teacherProfileClassId, setTeacherProfileClassId] = useState('');
  const [teacherProfileArmId, setTeacherProfileArmId] = useState('ALL');
  const [teacherProfileSubjectId, setTeacherProfileSubjectId] = useState('');
  const [isAssigningInProfile, setIsAssigningInProfile] = useState(false);

  // Search/Filters states
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');

  // Scheduled Exams & Tokens approval state
  const [exams, setExams] = useState<any[]>([]);
  const [examSearchQuery, setExamSearchQuery] = useState('');
  const [examClassFilter, setExamClassFilter] = useState('');
  const [examSessionFilter, setExamSessionFilter] = useState('');
  const [examTermFilter, setExamTermFilter] = useState('');
  const [selectedExam, setSelectedExam] = useState<any | null>(null);
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [approvePassword, setApprovePassword] = useState('');
  const [tokenCount, setTokenCount] = useState('50');
  const [examToApprove, setExamToApprove] = useState<any | null>(null);
  const [isTokenPrinting, setIsTokenPrinting] = useState(false);
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);
  const [tokenSearchTerm, setTokenSearchTerm] = useState('');
  const [tokenStatusFilter, setTokenStatusFilter] = useState<'all' | 'unused' | 'used'>('all');
  const [isDeletingTokens, setIsDeletingTokens] = useState(false);

  // Admin Exam Builder State
  const [questions, setQuestions] = useState<any[]>([]);
  const [isConfigureExamModalOpen, setIsConfigureExamModalOpen] = useState(false);
  const [isSavingAdminExam, setIsSavingAdminExam] = useState(false);
  const [adminExamForm, setAdminExamForm] = useState<{
    id: string;
    title: string;
    subjectId: string;
    classId: string;
    armId: string;
    duration: number;
    startTime: string;
    endTime: string;
    shuffleQuestions: boolean;
    shuffleOptions: boolean;
    isPublished: boolean;
    isApproved: boolean;
    enforceFullScreen: boolean;
    allowCalculator: 'none' | 'normal' | 'scientific';
    passMark: number;
    instructions: string;
    questionIds: string[];
    examType: ExamType;
    totalObjectiveMarks: number;
    totalTheoryMarks: number;
    theoryConfig: TheoryConfig;
    releaseResultsImmediately: boolean;
    allowReviewMissedAnswers: boolean;
    session: string;
    term: string;
  }>({
    id: '',
    title: '',
    subjectId: '',
    classId: '',
    armId: 'ALL',
    duration: 45,
    startTime: new Date().toISOString().substring(0, 16),
    endTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 16),
    shuffleQuestions: true,
    shuffleOptions: true,
    isPublished: true,
    isApproved: true,
    enforceFullScreen: true,
    allowCalculator: 'none',
    passMark: 50,
    instructions: 'Read instructions carefully before starting the exam.',
    questionIds: [],
    examType: 'OBJECTIVE_ONLY',
    totalObjectiveMarks: 0,
    totalTheoryMarks: 0,
    theoryConfig: {
      totalTheoryMarks: 0,
      requiredQuestionsCount: 1,
      totalQuestionsToAnswer: 1,
      instructions: '',
      questions: []
    },
    releaseResultsImmediately: false,
    allowReviewMissedAnswers: true,
    session: schoolSettings?.currentSession || '2025/2026',
    term: schoolSettings?.currentTerm || '1st Term'
  });

  // Reset token selection and search when switching exams
  useEffect(() => {
    setSelectedTokens([]);
    setTokenSearchTerm('');
  }, [selectedExam?.id]);

  // Import State
  const [importType, setImportType] = useState<'STUDENT' | 'TEACHER' | 'QUESTION' | 'SUBJECT'>('STUDENT');
  const [bulkSubjectId, setBulkSubjectId] = useState('');
  const [csvInputText, setCsvInputText] = useState('');
  const [importReport, setImportReport] = useState<{ success: number; failed: number; errors: string[] } | null>(null);
  const [isDraggingCsv, setIsDraggingCsv] = useState(false);

  const [showSqlPreview, setShowSqlPreview] = useState(false);
  const [sqlScriptText, setSqlScriptText] = useState('');

  const [isDraggingLogo, setIsDraggingLogo] = useState(false);

  const processLogoFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      addToast('Please upload a valid image file (PNG/JPEG)', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const img = new Image();
      img.onload = () => {
        // Resize logo to max 200x200 to keep serialized JSONB database payload extremely lightweight
        const canvas = document.createElement('canvas');
        const MAX_DIM = 200;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > MAX_DIM) {
            height *= MAX_DIM / width;
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width *= MAX_DIM / height;
            height = MAX_DIM;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const base64 = canvas.toDataURL('image/png', 0.85);
          setSchoolSettingsForm((prev: SchoolSetting) => ({ ...prev, schoolLogo: base64 }));
          addToast('School logo uploaded & optimized successfully!', 'success');
        }
      };
      img.src = evt.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Load Admin Data on tab mount
  useEffect(() => {
    if (schoolSettings) {
      setSchoolSettingsForm({
        schoolName: schoolSettings.schoolName,
        schoolLogo: schoolSettings.schoolLogo || '',
        currentSession: schoolSettings.currentSession,
        currentTerm: schoolSettings.currentTerm,
        address: schoolSettings.address || '',
        passMark: schoolSettings.passMark,
        allowScientificCalc: schoolSettings.allowScientificCalc,
        releaseResultsImmediately: schoolSettings.releaseResultsImmediately !== false,
        allowReviewMissedAnswers: schoolSettings.allowReviewMissedAnswers !== false,
        examActivationPasswordConfigured: Boolean(schoolSettings.examActivationPasswordConfigured)
      });
    }
  }, [schoolSettings]);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setUsers(await res.json());
      }
    } catch (e) {
      addToast('Error fetching user catalog', 'error');
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/admin/logs', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setLogs(await res.json());
      }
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
      addToast('Error fetching teacher assignments', 'error');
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
      console.error('Error fetching class subjects', e);
    }
  };

  const fetchQuestions = async () => {
    try {
      const res = await fetch('/api/teacher/questions', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setQuestions(await res.json());
    } catch (err) {
      console.error('Error fetching questions in AdminPanel:', err);
    }
  };

  const handleOpenAdminExamModal = (examToEdit?: any) => {
    fetchQuestions();
    setAdminExamQSearch('');
    setAdminExamQClassFilter('ALL');
    setAdminExamQSessionFilter('ALL');
    setAdminExamQTermFilter('ALL');
    setAdminExamQTopicFilter('ALL');
    setAdminExamQTypeFilter('ALL');
    setAdminExamQIncludeAllSubjects(false);

    if (examToEdit) {
      const normalizedQIds: string[] = (examToEdit.questionIds || [])
        .map((q: any) => (typeof q === 'string' ? q : q?.id))
        .filter(Boolean);

      setAdminExamForm({
        id: examToEdit.id || '',
        title: examToEdit.title || '',
        subjectId: examToEdit.subjectId || subjects[0]?.id || '',
        classId: examToEdit.classId || classes[0]?.id || '',
        armId: examToEdit.armId || 'ALL',
        duration: Number(examToEdit.duration) || 45,
        startTime: examToEdit.startTime
          ? String(examToEdit.startTime).substring(0, 16)
          : new Date().toISOString().substring(0, 16),
        endTime: examToEdit.endTime
          ? String(examToEdit.endTime).substring(0, 16)
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 16),
        shuffleQuestions: examToEdit.shuffleQuestions !== false,
        shuffleOptions: examToEdit.shuffleOptions !== false,
        isPublished: examToEdit.isPublished !== false,
        isApproved: Boolean(examToEdit.isApproved),
        enforceFullScreen: examToEdit.enforceFullScreen !== false,
        allowCalculator: examToEdit.allowCalculator || 'none',
        passMark: Number(examToEdit.passMark) || 50,
        instructions: examToEdit.instructions || '',
        questionIds: normalizedQIds,
        examType: (examToEdit.examType || 'OBJECTIVE_ONLY') as ExamType,
        totalObjectiveMarks: Number(examToEdit.totalObjectiveMarks) || normalizedQIds.length || 0,
        totalTheoryMarks: Number(examToEdit.totalTheoryMarks || examToEdit.theoryConfig?.totalTheoryMarks || 0),
        theoryConfig: examToEdit.theoryConfig || {
          totalTheoryMarks: Number(examToEdit.totalTheoryMarks) || 0,
          requiredQuestionsCount: 1,
          totalQuestionsToAnswer: 1,
          instructions: '',
          questions: []
        },
        releaseResultsImmediately: Boolean(examToEdit.releaseResultsImmediately),
        allowReviewMissedAnswers: examToEdit.allowReviewMissedAnswers !== false,
        session: examToEdit.session || schoolSettings?.currentSession || '2025/2026',
        term: examToEdit.term || schoolSettings?.currentTerm || '1st Term'
      });
    } else {
      setAdminExamForm({
        id: '',
        title: '',
        subjectId: subjects[0]?.id || '',
        classId: classes[0]?.id || '',
        armId: 'ALL',
        duration: 45,
        startTime: new Date().toISOString().substring(0, 16),
        endTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 16),
        shuffleQuestions: true,
        shuffleOptions: true,
        isPublished: true,
        isApproved: true,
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
          requiredQuestionsCount: 1,
          totalQuestionsToAnswer: 1,
          instructions: '',
          questions: []
        },
        releaseResultsImmediately: false,
        allowReviewMissedAnswers: true,
        session: schoolSettings?.currentSession || '2025/2026',
        term: schoolSettings?.currentTerm || '1st Term'
      });
    }
    setIsConfigureExamModalOpen(true);
  };

  const submitAdminExam = async (openPrintAfter = false) => {
    if (!adminExamForm.title.trim() || !adminExamForm.subjectId || !adminExamForm.classId) {
      addToast('Please enter title, select subject, and select target class', 'warning');
      return;
    }

    const examType = adminExamForm.examType || 'OBJECTIVE_ONLY';
    const theoryQs = adminExamForm.theoryConfig?.questions || [];

    if (examType === 'OBJECTIVE_ONLY' && adminExamForm.questionIds.length === 0) {
      addToast('Please select at least one objective question from the question bank', 'warning');
      return;
    }
    if (examType === 'THEORY_ONLY' && theoryQs.length === 0) {
      addToast('Please configure at least one theory question for a Theory exam', 'warning');
      return;
    }
    if (examType === 'HYBRID' && (adminExamForm.questionIds.length === 0 || theoryQs.length === 0)) {
      addToast('Hybrid exams require both objective questions from the bank and theory questions', 'warning');
      return;
    }

    const selectedObjMarkSum = questions
      .filter(q => adminExamForm.questionIds.includes(q.id))
      .reduce((sum, q) => sum + (Number(q.marks) || 1), 0);

    const effectiveObjMarks = examType === 'THEORY_ONLY'
      ? 0
      : (adminExamForm.totalObjectiveMarks > 0 ? adminExamForm.totalObjectiveMarks : selectedObjMarkSum);
    const effectiveTheoryMarks = examType === 'OBJECTIVE_ONLY'
      ? 0
      : (adminExamForm.totalTheoryMarks || adminExamForm.theoryConfig?.totalTheoryMarks || 0);

    const isEdit = Boolean(adminExamForm.id);
    const url = isEdit ? `/api/admin/exams/${adminExamForm.id}` : '/api/admin/exams';
    const method = isEdit ? 'PUT' : 'POST';

    setIsSavingAdminExam(true);
    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...adminExamForm,
          armId: adminExamForm.armId === 'ALL' ? null : adminExamForm.armId,
          totalObjectiveMarks: effectiveObjMarks,
          totalTheoryMarks: effectiveTheoryMarks,
          recalculateMarks: effectiveObjMarks === selectedObjMarkSum,
          theoryConfig: examType === 'OBJECTIVE_ONLY' ? undefined : adminExamForm.theoryConfig,
          isPublished: true,
          isApproved: adminExamForm.isApproved !== undefined ? adminExamForm.isApproved : true
        })
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        addToast(
          isEdit
            ? 'Examination paper updated and saved!'
            : 'New examination paper formulated, saved to database, and approved!',
          'success'
        );
        setIsConfigureExamModalOpen(false);
        await fetchExams();
        if (data && data.id) {
          setSelectedExam(data);
          if (openPrintAfter) {
            setPrintablePaperExamIds(null);
            setPrintableMockExam(null);
            setPrintableMockBatch(null);
            setPrintablePaperExam(data);
          }
        }
      } else {
        addToast(data.error || 'Failed to save exam paper', 'error');
      }
    } catch {
      addToast('Connection failed while saving exam paper', 'error');
    } finally {
      setIsSavingAdminExam(false);
    }
  };

  const handleSaveAdminExam = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAdminExam(false);
  };

  const fetchExams = async () => {
    try {
      const res = await fetch('/api/teacher/exams', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setExams(data);
        // Refresh detail selection if visible
        if (selectedExam) {
          const updated = data.find((e: any) => e.id === selectedExam.id);
          if (updated) setSelectedExam(updated);
        }
      }
    } catch (err) {
      console.error('Error fetching exams:', err);
    }
  };

  const fetchResults = async () => {
    try {
      const res = await fetch('/api/admin/results', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      }
    } catch (err) {
      console.error('Error fetching admin results:', err);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await fetch('/api/admin/students', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setStudents(data);
      }
    } catch (err) {
      console.error('Error fetching admin students:', err);
    }
  };

  const handlePrintSlip = (record: any, examObj: any) => {
    const student = students.find(s => s.id === record.studentId) || {
      id: record.studentId,
      firstName: record.studentName?.split(' ')[0] || 'Candidate',
      lastName: record.studentName?.split(' ').slice(1).join(' ') || '',
      admissionNo: record.admissionNo || 'N/A'
    };
    setPrintableResultSlip({ result: record, exam: examObj, student });
    setTimeout(() => {
      window.print();
    }, 250);
  };

  const handlePrintBulk = (examObj: any) => {
    const examResults = results.filter(r => String(r.examId) === String(examObj.id) && (r.status === 'submitted' || r.status === 'completed'));
    if (examResults.length === 0) {
      addToast('No completed result records available for this exam.', 'info');
      return;
    }
    const slips = examResults.map(r => {
      const student = students.find(s => s.id === r.studentId) || {
        id: r.studentId,
        firstName: r.studentName?.split(' ')[0] || 'Candidate',
        lastName: r.studentName?.split(' ').slice(1).join(' ') || '',
        admissionNo: r.admissionNo || 'N/A'
      };
      return { result: r, exam: examObj, student };
    });
    setPrintableBulkResults(slips);
    setTimeout(() => {
      window.print();
    }, 250);
  };

  const handlePrintLedger = (examObj: any) => {
    const examResults = results.filter(r => String(r.examId) === String(examObj.id) && (r.status === 'submitted' || r.status === 'completed'));
    if (examResults.length === 0) {
      addToast('No completed result records to generate institutional ledger.', 'info');
      return;
    }

    const records = examResults.map((r, index) => {
      const student = students.find(s => s.id === r.studentId);
      const percentage = (r.score / (r.totalPossible || 1)) * 100;
      const pass = percentage >= (schoolSettings?.passMark || 50);
      return {
        sn: index + 1,
        studentName: student ? `${student.lastName}, ${student.firstName} ${student.otherName || ''}`.trim() : (r.studentName || 'Student ' + r.studentId),
        admissionNo: student?.admissionNo || r.admissionNo || 'N/A',
        score: r.score,
        totalPossible: r.totalPossible,
        percentage: Number(percentage.toFixed(1)),
        grade: percentage >= 75 ? 'A' : percentage >= 65 ? 'B' : percentage >= 50 ? 'C' : percentage >= 40 ? 'D' : 'F',
        status: (pass ? 'PASS' : 'FAIL') as 'PASS' | 'FAIL',
        violations: r.violations || 0,
        submittedAt: r.submittedAt
      };
    });

    // Sort by score descending for positions
    records.sort((a, b) => b.score - a.score);
    records.forEach((r, idx) => { r.sn = idx + 1; });

    const totalStudents = records.length;
    const passedCount = records.filter(r => r.status === 'PASS').length;
    const averageScore = records.reduce((acc, curr) => acc + curr.score, 0) / (totalStudents || 1);
    const averagePercentage = records.reduce((acc, curr) => acc + curr.percentage, 0) / (totalStudents || 1);
    const highestScore = Math.max(...records.map(r => r.score));
    const lowestScore = Math.min(...records.map(r => r.score));

    setPrintableResultLedger({
      exam: examObj,
      records,
      stats: {
        totalStudents,
        averageScore: Number(averageScore.toFixed(1)),
        averagePercentage: Number(averagePercentage.toFixed(1)),
        passRate: Number(((passedCount / (totalStudents || 1)) * 100).toFixed(1)),
        highestScore,
        lowestScore
      }
    });

    setTimeout(() => {
      window.print();
    }, 250);
  };

  const handleToggleExamCompleted = async (examId: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/admin/exams/${examId}/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isCompleted: !currentStatus })
      });
      const data = await res.json();
      if (res.ok) {
        addToast(
          !currentStatus 
            ? 'Exam marked as COMPLETED & CLOSED. Candidate review is now unlocked and no new sessions may start.' 
            : 'Exam re-opened for testing.', 
          'success'
        );
        fetchExams();
      } else {
        addToast(data.error || 'Failed to update exam completion status', 'error');
      }
    } catch (e: any) {
      addToast(e?.message || 'Error updating exam status', 'error');
    }
  };

  const handleOpenMalpracticeModal = (result: any) => {
    setSelectedMalpracticeResult(result);
    setMalpracticeDecisionChoice(result.malpracticeDecision === 'RESEAT_ALLOWED' ? 'RESEAT_ALLOWED' : 'FAILED');
    setMalpracticeNotes(result.adminDecisionNotes || '');
    setIsMalpracticeModalOpen(true);
  };

  const handleSubmitMalpracticeDecision = async () => {
    if (!selectedMalpracticeResult) return;
    setIsSubmittingMalpractice(true);
    try {
      const res = await fetch(`/api/admin/results/${selectedMalpracticeResult.id}/malpractice-decision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          decision: malpracticeDecisionChoice,
          notes: malpracticeNotes
        })
      });
      const data = await res.json();
      if (res.ok) {
        addToast(data.message || 'Malpractice decision recorded successfully', 'success');
        setIsMalpracticeModalOpen(false);
        setSelectedMalpracticeResult(null);
        fetchResults();
        fetchExams();
      } else {
        addToast(data.error || 'Failed to record malpractice decision', 'error');
      }
    } catch (e: any) {
      addToast(e?.message || 'Error communicating with server', 'error');
    } finally {
      setIsSubmittingMalpractice(false);
    }
  };

  // Study Groups Management & Lockdown State
  const [adminGroups, setAdminGroups] = useState<any[]>([]);
  const [isLoadingAdminGroups, setIsLoadingAdminGroups] = useState(false);
  const [isTogglingAllGroups, setIsTogglingAllGroups] = useState(false);

  // Class Monitors State
  const [classMonitors, setClassMonitors] = useState<any[]>([]);
  const [isLoadingMonitors, setIsLoadingMonitors] = useState(false);
  const [isAssignMonitorModalOpen, setIsAssignMonitorModalOpen] = useState(false);
  const [monitorClassId, setMonitorClassId] = useState('');
  const [monitorStudentId, setMonitorStudentId] = useState('');
  const [isSavingMonitor, setIsSavingMonitor] = useState(false);

  // Mock Practice Exams Broadsheet State
  const [adminMockExams, setAdminMockExams] = useState<any[]>([]);
  const [adminMockResults, setAdminMockResults] = useState<any[]>([]);
  const [isLoadingMockExams, setIsLoadingMockExams] = useState(false);
  const [selectedMockForReview, setSelectedMockForReview] = useState<any | null>(null);

  const fetchAdminGroups = async () => {
    if (!token) return;
    try {
      setIsLoadingAdminGroups(true);
      const res = await fetch('/api/study-groups', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setAdminGroups(await res.json());
    } catch {
      // ignore
    } finally {
      setIsLoadingAdminGroups(false);
    }
  };

  const handleToggleAllGroupsSuspension = async (suspend: boolean) => {
    if (!confirm(suspend 
      ? 'EMERGENCY LOCKDOWN: Are you sure you want to SUSPEND ALL study groups across the school? Group chats will be frozen immediately to protect examination integrity.' 
      : 'Are you sure you want to RESTORE all study groups to active state?')) {
      return;
    }
    try {
      setIsTogglingAllGroups(true);
      const res = await fetch('/api/admin/study-groups/suspend-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ suspend })
      });
      if (res.ok) {
        addToast(suspend ? 'All study groups locked down successfully!' : 'All study groups restored to active status!', 'success');
        fetchAdminGroups();
      } else {
        const err = await res.json().catch(() => ({}));
        addToast(err.error || 'Failed to update groups state', 'error');
      }
    } catch {
      addToast('Network error updating groups state', 'error');
    } finally {
      setIsTogglingAllGroups(false);
    }
  };

  const fetchClassMonitors = async () => {
    if (!token) return;
    try {
      setIsLoadingMonitors(true);
      const res = await fetch('/api/admin/class-monitors', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setClassMonitors(await res.json());
    } catch {
      // ignore
    } finally {
      setIsLoadingMonitors(false);
    }
  };

  const handleAssignClassMonitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!monitorClassId || !monitorStudentId) {
      addToast('Select both class and student', 'warning');
      return;
    }
    try {
      setIsSavingMonitor(true);
      const res = await fetch('/api/admin/class-monitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ classId: monitorClassId, studentId: monitorStudentId })
      });
      if (res.ok) {
        addToast('Class monitor appointed successfully with automatic channel admin status!', 'success');
        setIsAssignMonitorModalOpen(false);
        setMonitorClassId('');
        setMonitorStudentId('');
        fetchClassMonitors();
      } else {
        const err = await res.json().catch(() => ({}));
        addToast(err.error || 'Failed to assign class monitor', 'error');
      }
    } catch {
      addToast('Error assigning class monitor', 'error');
    } finally {
      setIsSavingMonitor(false);
    }
  };

  const handleRevokeClassMonitor = async (id: string) => {
    if (!confirm('Are you sure you want to revoke this student\'s class monitor appointment?')) return;
    try {
      const res = await fetch(`/api/admin/class-monitors/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        addToast('Class monitor revoked successfully', 'info');
        fetchClassMonitors();
      } else {
        addToast('Failed to revoke monitor', 'error');
      }
    } catch {
      addToast('Network error revoking monitor', 'error');
    }
  };

  const fetchAdminMockData = async () => {
    if (!token) return;
    try {
      setIsLoadingMockExams(true);
      const [exRes, resRes] = await Promise.all([
        fetch('/api/mock-exams', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/mock-exams/results/all', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (exRes.ok) setAdminMockExams(await exRes.json());
      if (resRes.ok) setAdminMockResults(await resRes.json());
    } catch {
      // ignore
    } finally {
      setIsLoadingMockExams(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'users' || activeTab === 'overview' || activeTab === 'assignments' || activeTab === 'monitors') {
      fetchUsers();
    }
    if (activeTab === 'logs' || activeTab === 'overview') {
      fetchLogs();
    }
    if (activeTab === 'assignments' || activeTab === 'overview' || activeTab === 'structure' || activeTab === 'users') {
      fetchAssignments();
      fetchClassSubjects();
    }
    if (activeTab === 'groups') {
      fetchAdminGroups();
    }
    if (activeTab === 'monitors') {
      fetchClassMonitors();
    }
    if (activeTab === 'mockExams') {
      fetchAdminMockData();
    }
    if (activeTab === 'exams' || activeTab === 'overview' || activeTab === 'imports' || activeTab === 'results' || activeTab === 'questions') {
      fetchExams();
      fetchQuestions();
    }
    if (activeTab === 'results' || activeTab === 'overview') {
      fetchResults();
      fetchStudents();
    }
  }, [activeTab]);

  // Sidebar Configuration
  const sidebarItems = [
    { id: 'overview', label: 'System Overview', icon: <ShieldCheck /> },
    { id: 'structure', label: 'School Structure', icon: <Layers /> },
    { id: 'assignments', label: 'Teacher Assignments', icon: <Layers /> },
    { id: 'groups', label: 'Study Groups & Lockdown', icon: <Users /> },
    { id: 'monitors', label: 'Class Monitors', icon: <UserCheck /> },
    { id: 'mockExams', label: 'Mock Practice Broadsheet', icon: <Award /> },
    { id: 'exams', label: 'Exam Approvals & Tokens', icon: <BookOpen /> },
    { id: 'questions', label: 'Question Bank', icon: <HelpCircle /> },
    { id: 'results', label: 'Results & Broadsheets', icon: <Award /> },
    { id: 'users', label: 'User Accounts', icon: <Users /> },
    { id: 'announcements', label: 'Announcements & Notices', icon: <Bell /> },
    { id: 'imports', label: 'Bulk Imports', icon: <Upload /> },
    { id: 'settings', label: 'System Settings', icon: <Settings /> },
    { id: 'logs', label: 'System Audit Logs', icon: <FileText /> }
  ];

  // Calculated Exam approvals filtering
  const filteredExams = exams.filter((exam) => {
    const query = examSearchQuery.trim().toLowerCase();
    const subjObj = subjects.find(s => s.id === exam.subjectId);
    const subjectName = subjObj ? subjObj.name.toLowerCase() : '';
    const subjectCode = subjObj && subjObj.code ? subjObj.code.toLowerCase() : '';
    const titleMatch = exam.title.toLowerCase().includes(query);
    const subjectMatch = subjectName.includes(query) || subjectCode.includes(query);
    const matchesSearch = query === '' || titleMatch || subjectMatch;

    const matchesClass = examClassFilter === '' || exam.classId === examClassFilter;

    const matchesSession = examSessionFilter === '' || !exam.session || exam.session === examSessionFilter;
    const matchesTerm =
      examTermFilter === '' ||
      !exam.term ||
      normalizeTermKey(exam.term) === normalizeTermKey(examTermFilter);

    return matchesSearch && matchesClass && matchesSession && matchesTerm;
  });

  const handleApproveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examToApprove) return;
    try {
      const res = await fetch(`/api/admin/exams/${examToApprove.id}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ password: approvePassword })
      });
      const data = await res.json();
      if (res.ok) {
        addToast(`Exam "${examToApprove.title}" has been approved and activated!`, 'success');
        setIsApproveModalOpen(false);
        setApprovePassword('');
        setExamToApprove(null);
        fetchExams();
      } else {
        addToast(data.error || 'Failed to approve exam', 'error');
      }
    } catch (err) {
      addToast('An error occurred during exam approval', 'error');
    }
  };

  const handleDisapproveExam = async (exam: any) => {
    try {
      const res = await fetch(`/api/admin/exams/${exam.id}/disapprove`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        addToast(`Exam "${exam.title}" has been suspended/deactivated.`, 'info');
        fetchExams();
      } else {
        addToast(data.error || 'Failed to deactivate exam', 'error');
      }
    } catch (err) {
      addToast('An error occurred during deactivation', 'error');
    }
  };

  const handleOpenRetakeModal = (record: any, examObj: any, studentObj: any) => {
    setRetakeRecord(record);
    setRetakeExam(examObj);
    setRetakeStudent(studentObj);
    setRetakeQuestionIds(examObj?.questionIds ? [...examObj.questionIds] : []);
    setRetakeChangeQuestions(false);
    setRetakeResetToken(true);
    setIsRetakeModalOpen(true);
  };

  const handleConfirmRetake = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!retakeRecord || !retakeExam) return;
    setIsSubmittingRetake(true);
    try {
      const payload: any = {
        studentId: retakeRecord.studentId,
        resetToken: retakeResetToken
      };
      if (retakeChangeQuestions) {
        payload.questionIds = retakeQuestionIds;
      }
      const res = await fetch(`/api/admin/exams/${retakeExam.id}/allow-retake`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        addToast(data.message || 'Candidate retake authorized successfully!', 'success');
        setIsRetakeModalOpen(false);
        setRetakeRecord(null);
        setRetakeExam(null);
        setRetakeStudent(null);
        fetchResults();
        fetchExams();
      } else {
        addToast(data.error || 'Failed to authorize retake', 'error');
      }
    } catch (err: any) {
      addToast(err?.message || 'Error communicating with server', 'error');
    } finally {
      setIsSubmittingRetake(false);
    }
  };

  const handleGenerateTokens = async (examId: string) => {
    try {
      const res = await fetch(`/api/admin/exams/${examId}/tokens/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ count: parseInt(tokenCount) || 50 })
      });
      const data = await res.json();
      if (res.ok) {
        addToast(`Successfully generated ${tokenCount} access tokens!`, 'success');
        if (data.tokens && selectedExam) {
          setSelectedExam((prev: any) => prev ? {
            ...prev,
            tokens: [...(prev.tokens || []), ...data.tokens]
          } : null);
        }
        await fetchExams();
      } else {
        addToast(data.error || 'Failed to generate tokens', 'error');
      }
    } catch (err) {
      addToast('An error occurred during token generation', 'error');
    }
  };

  const handleDeleteSingleToken = async (examId: string, tokenCode: string) => {
    setIsDeletingTokens(true);
    try {
      const res = await fetch(`/api/admin/exams/${examId}/tokens/${tokenCode}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        addToast(`Access token ${tokenCode} deleted successfully`, 'success');
        setSelectedTokens(prev => prev.filter(t => t.toUpperCase() !== tokenCode.toUpperCase()));
        setSelectedExam((prev: any) => prev ? {
          ...prev,
          tokens: (prev.tokens || []).filter((t: any) => t.token.toUpperCase() !== tokenCode.toUpperCase())
        } : null);
        fetchExams();
      } else {
        addToast(data.error || 'Failed to delete token', 'error');
      }
    } catch (err: any) {
      addToast(err?.message || 'Network error deleting token', 'error');
    } finally {
      setIsDeletingTokens(false);
    }
  };

  const handleDeleteBulkTokens = async (examId: string, customList?: string[]) => {
    const listToDelete = customList || selectedTokens;
    if (!listToDelete || listToDelete.length === 0) {
      addToast('Please select at least one token to delete', 'warning');
      return;
    }

    setIsDeletingTokens(true);
    try {
      const res = await fetch(`/api/admin/exams/${examId}/tokens/delete-bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ tokens: listToDelete })
      });
      const data = await res.json();
      if (res.ok) {
        addToast(`Successfully deleted ${listToDelete.length} access tokens`, 'success');
        const deleteSet = new Set(listToDelete.map(t => t.toUpperCase()));
        setSelectedTokens(prev => prev.filter(t => !deleteSet.has(t.toUpperCase())));
        setSelectedExam((prev: any) => prev ? {
          ...prev,
          tokens: (prev.tokens || []).filter((t: any) => !deleteSet.has(t.token.toUpperCase()))
        } : null);
        fetchExams();
      } else {
        addToast(data.error || 'Failed to delete tokens in bulk', 'error');
      }
    } catch (err: any) {
      addToast(err?.message || 'Network error performing bulk deletion', 'error');
    } finally {
      setIsDeletingTokens(false);
    }
  };

  const handleClearAllTokens = async (examId: string) => {
    setIsDeletingTokens(true);
    try {
      const res = await fetch(`/api/admin/exams/${examId}/tokens`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        addToast('All entrance access tokens cleared successfully', 'info');
        setSelectedTokens([]);
        setSelectedExam((prev: any) => prev ? { ...prev, tokens: [] } : null);
        fetchExams();
      } else {
        addToast(data.error || 'Failed to clear tokens', 'error');
      }
    } catch (err: any) {
      addToast(err?.message || 'Network error clearing tokens', 'error');
    } finally {
      setIsDeletingTokens(false);
    }
  };

  // School Settings Update Action
  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSchoolSettings(schoolSettingsForm);
  };

  // Bulk Assign Action
  const handleBulkAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignTeacher) {
      addToast('Please select a teacher', 'warning');
      return;
    }
    if (selectedAssignClasses.length === 0) {
      addToast('Please select at least one class', 'warning');
      return;
    }
    if (selectedAssignSubjects.length === 0) {
      addToast('Please select at least one subject', 'warning');
      return;
    }

    try {
      const res = await fetch('/api/admin/assignments/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          teacherId: selectedAssignTeacher,
          classIds: selectedAssignClasses,
          subjectIds: selectedAssignSubjects,
          armId: selectedAssignArm === 'ALL' ? null : selectedAssignArm
        })
      });

      if (res.ok) {
        const data = await res.json();
        addToast(data.message || 'Bulk assignment completed successfully', 'success');
        setSelectedAssignClasses([]);
        setSelectedAssignSubjects([]);
        fetchAssignments();
      } else {
        const err = await res.json();
        addToast(err.error || 'Assignment conflict detected', 'error');
      }
    } catch (e) {
      addToast('Network connection error', 'error');
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!confirm('Are you sure you want to delete this teacher assignment?')) return;
    try {
      const res = await fetch(`/api/admin/assignments/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        addToast('Assignment deleted', 'info');
        fetchAssignments();
      }
    } catch (e) {
      addToast('Delete operation failed', 'error');
    }
  };

  const handleAllocateCurriculum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCurriculumClass) {
      addToast('Please select a class to allocate curriculum subjects to', 'warning');
      return;
    }
    if (selectedCurriculumSubjects.length === 0) {
      addToast('Please select at least one subject to allocate to this class', 'warning');
      return;
    }
    try {
      setIsAllocatingCurriculum(true);
      const res = await fetch('/api/admin/class-subjects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          classId: selectedCurriculumClass,
          subjectIds: selectedCurriculumSubjects,
          armId: selectedCurriculumArm === 'ALL' ? null : selectedCurriculumArm,
          isGeneral: selectedCurriculumArm === 'ALL'
        })
      });
      if (res.ok) {
        const data = await res.json();
        addToast(data.message || 'Subjects successfully allocated to class curriculum', 'success');
        setSelectedCurriculumSubjects([]);
        fetchClassSubjects();
      } else {
        const err = await res.json();
        addToast(err.error || 'Failed to allocate curriculum subjects', 'error');
      }
    } catch (e) {
      addToast('Network error allocating curriculum', 'error');
    } finally {
      setIsAllocatingCurriculum(false);
    }
  };

  const handleRemoveClassSubject = async (classId: string, subjectId: string, armId?: string | null) => {
    if (!confirm('Are you sure you want to remove this subject from the class curriculum?')) return;
    try {
      const url = `/api/admin/class-subjects/${classId}/${subjectId}${armId ? `?armId=${encodeURIComponent(armId)}` : ''}`;
      const res = await fetch(url, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        addToast('Subject removed from class curriculum', 'info');
        fetchClassSubjects();
        fetchAssignments();
      } else {
        const err = await res.json();
        addToast(err.error || 'Failed to remove class subject', 'error');
      }
    } catch (e) {
      addToast('Network error removing class subject', 'error');
    }
  };

  const handleAssignToTeacherInProfile = async (teacherId: string) => {
    if (!teacherProfileClassId || !teacherProfileSubjectId) {
      addToast('Select both a class and an allocated subject', 'warning');
      return;
    }
    try {
      setIsAssigningInProfile(true);
      const res = await fetch('/api/admin/assignments/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          teacherId,
          classIds: [teacherProfileClassId],
          subjectIds: [teacherProfileSubjectId],
          armId: teacherProfileArmId === 'ALL' ? null : teacherProfileArmId
        })
      });
      if (res.ok) {
        addToast('Teacher assigned to class subject successfully', 'success');
        setTeacherProfileSubjectId('');
        fetchAssignments();
      } else {
        const err = await res.json();
        addToast(err.error || 'Failed to assign teacher', 'error');
      }
    } catch (e) {
      addToast('Network error assigning teacher', 'error');
    } finally {
      setIsAssigningInProfile(false);
    }
  };

  // Class Management actions
  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classFormName) return;
    try {
      const res = await fetch('/api/admin/classes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: classFormName })
      });
      if (res.ok) {
        addToast('Class created successfully', 'success');
        setClassFormName('');
        fetchMetadata();
      }
    } catch (e) {
      addToast('Connection failure', 'error');
    }
  };

  const handleDeleteClass = async (id: string) => {
    if (!confirm('Are you sure you want to remove this class structure? Students linked to this class will need reallocation.')) return;
    try {
      const res = await fetch(`/api/admin/classes/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        addToast('Class removed', 'info');
        fetchMetadata();
      }
    } catch (e) {
      addToast('Action failed', 'error');
    }
  };

  // Subject Management actions
  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectFormName) return;
    try {
      const res = await fetch('/api/admin/subjects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: subjectFormName, code: subjectFormCode })
      });
      if (res.ok) {
        addToast('Subject added', 'success');
        setSubjectFormName('');
        setSubjectFormCode('');
        fetchMetadata();
      }
    } catch (e) {
      addToast('Connection failure', 'error');
    }
  };

  const handleDeleteSubject = async (id: string) => {
    if (!confirm('Are you sure you want to remove this subject?')) return;
    try {
      const res = await fetch(`/api/admin/subjects/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        addToast('Subject deleted', 'info');
        fetchMetadata();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Arm Management actions
  const handleCreateArm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!armFormName) return;
    try {
      const res = await fetch('/api/admin/arms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: armFormName })
      });
      if (res.ok) {
        addToast('Arm created', 'success');
        setArmFormName('');
        fetchMetadata();
      }
    } catch (e) {
      addToast('Connection failure', 'error');
    }
  };

  const handleDeleteArm = async (id: string) => {
    if (!confirm('Are you sure you want to delete this class arm?')) return;
    try {
      const res = await fetch(`/api/admin/arms/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        addToast('Arm removed', 'info');
        fetchMetadata();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // User CRUD actions
  const handleOpenUserModal = (userToEdit?: any) => {
    if (userToEdit) {
      setUserForm({
        id: userToEdit.id,
        username: userToEdit.username,
        password: '', // blank by default to protect
        role: userToEdit.role,
        firstName: userToEdit.firstName,
        lastName: userToEdit.lastName,
        otherName: userToEdit.otherName || '',
        email: userToEdit.email || '',
        phone: userToEdit.phone || '',
        admissionNo: userToEdit.admissionNo || '',
        classId: userToEdit.classId || '',
        armId: userToEdit.armId || '',
        parentPhone: userToEdit.parentPhone || ''
      });
    } else {
      setUserForm({
        id: '',
        username: '',
        password: '',
        role: 'STUDENT',
        firstName: '',
        lastName: '',
        otherName: '',
        email: '',
        phone: '',
        admissionNo: '',
        classId: classes[0]?.id || '',
        armId: arms[0]?.id || '',
        parentPhone: ''
      });
    }
    setIsUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!userForm.id;
    const url = isEdit ? `/api/admin/users/${userForm.id}` : '/api/admin/users';
    const method = isEdit ? 'PUT' : 'POST';

    // Validate fields
    if (!userForm.username || (!isEdit && !userForm.password) || !userForm.firstName || !userForm.lastName) {
      addToast('Please fill out all required profile credentials', 'warning');
      return;
    }

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(userForm)
      });

      if (res.ok) {
        addToast(isEdit ? 'User updated successfully' : 'User account provisioned successfully', 'success');
        setIsUserModalOpen(false);
        fetchUsers();
      } else {
        const err = await res.json();
        addToast(err.error || 'Operation failed', 'error');
      }
    } catch (e) {
      addToast('Database connection error', 'error');
    }
  };

  const handleToggleStatus = async (userToUpdate: any) => {
    try {
      const res = await fetch(`/api/admin/users/${userToUpdate.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: !userToUpdate.status })
      });
      if (res.ok) {
        addToast(`User ${userToUpdate.status ? 'Deactivated' : 'Activated'}`, 'info');
        fetchUsers();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you absolutely sure you want to permanently delete this user account? This cannot be undone.')) return;
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        addToast('Account deleted permanently', 'info');
        fetchUsers();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // CSV Template Creator
  const triggerCSVTemplateDownload = (type: string) => {
    let headers = '';
    let filename = '';
    if (type === 'STUDENT') {
      headers = 'admissionNo,firstName,lastName,otherName,gender,classId,armId,parentPhone,password';
      filename = 'cbt_student_import_template.csv';
    } else if (type === 'SUBJECT') {
      headers = 'name,code,classIds,description';
      const sampleClasses = classes.slice(0, 3).map(c => c.name).join('; ') || 'JSS 1; JSS 2; JSS 3';
      const sample1 = `"Mathematics","MTH101","${sampleClasses}","Core General Mathematics Syllabus"`;
      const sample2 = `"English Language","ENG101","${sampleClasses}","English Grammar and Literature in English"`;
      const sample3 = `"Basic Science","BSC101","${sampleClasses}","Introductory Integrated Science Curriculum"`;
      const csvContent = `${headers}\n${sample1}\n${sample2}\n${sample3}\n`;
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', 'cbt_bulk_subjects_template.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      addToast('Subject CSV bulk template downloaded with multi-class sample rows.', 'success');
      return;
    } else if (type === 'QUESTION') {
      const qHeaders = 'content,optionA,optionB,optionC,optionD,correctAnswer,explanation,marks,difficulty,topic,type,classId,term,session';
      const sampleClass = classes[0]?.id || 'class-jss1';
      const sampleSession = schoolSettings?.currentSession || '2025/2026';
      const sampleTerm = schoolSettings?.currentTerm || 'First Term';

      const sampleRow1 = `"What is the primary function of chlorophyll in plant photosynthesis?","Trapping light energy from the sun","Absorbing water from the root system","Releasing nitrogen into the atmosphere","Synthesizing lipids in the vacuole","A","Chlorophyll pigments absorb photons to power light-dependent reactions of photosynthesis.",2,"Easy","Plant Physiology","MULTIPLE_CHOICE","${sampleClass}","${sampleTerm}","${sampleSession}"`;
      const sampleRow2 = `"Which of the following organic compounds serves as the primary structural component of plant cell walls?","Glycogen","Cellulose","Starch","Chitin","B","Cellulose is a linear polymer of beta-glucose units that forms rigid microfibrils in the plant cell wall.",2,"Medium","Cell Biology","MULTIPLE_CHOICE","${sampleClass}","${sampleTerm}","${sampleSession}"`;

      const csvContent = `${qHeaders}\n${sampleRow1}\n${sampleRow2}\n`;
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', 'cbt_question_bulk_template.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      addToast('Standard question CSV template downloaded with 2 pre-filled sample rows.', 'success');
      return;
    } else {
      headers = 'teacherId,name,email,phone,username,password';
      filename = 'cbt_teacher_import_template.csv';
    }

    const blob = new Blob([headers], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Bulk Deletion of Questions by Administrator
  const handleBulkDeleteAdminQuestions = async () => {
    if (selectedAdminQIds.length === 0) return;
    if (!confirm(`Are you sure you want to permanently delete all ${selectedAdminQIds.length} selected questions from the institutional question bank? This action cannot be undone.`)) return;

    setIsDeletingAdminQs(true);
    try {
      const res = await fetch('/api/admin/questions/bulk-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ids: selectedAdminQIds })
      });
      const data = await res.json();
      if (res.ok) {
        addToast(data.message || `Successfully deleted ${selectedAdminQIds.length} questions.`, 'success');
        setSelectedAdminQIds([]);
        fetchQuestions();
      } else {
        throw new Error(data.error || 'Failed to bulk delete questions');
      }
    } catch (e: any) {
      addToast(e.message || 'Bulk deletion failed', 'error');
    } finally {
      setIsDeletingAdminQs(false);
    }
  };

  const handleDeleteSingleAdminQuestion = async (qId: string) => {
    if (!confirm('Are you sure you want to permanently delete this question from the bank?')) return;
    try {
      const res = await fetch(`/api/admin/questions/${qId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        addToast('Question deleted successfully from bank', 'success');
        setSelectedAdminQIds(prev => prev.filter(id => id !== qId));
        fetchQuestions();
      } else {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete question');
      }
    } catch (e: any) {
      addToast(e.message || 'Delete question failed', 'error');
    }
  };

  // CSV Custom Parser with Quoted Comma Safety
  const handleCSVImport = async () => {
    if (!csvInputText.trim()) {
      addToast('Paste CSV data or upload a file first', 'warning');
      return;
    }

    if (importType === 'QUESTION' && !bulkSubjectId) {
      addToast('Please select a target subject register for questions', 'warning');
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

    const isQuestion = importType === 'QUESTION';
    const isSubject = importType === 'SUBJECT';
    const endpoint = isQuestion 
      ? '/api/teacher/questions/bulk-import' 
      : isSubject 
      ? '/api/admin/subjects/bulk-import' 
      : '/api/admin/users/bulk-import';
    const payload = isQuestion 
      ? { rows, subjectId: bulkSubjectId }
      : isSubject
      ? { rows }
      : { type: importType, rows };

    // Post to Server
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const report = await res.json();
        setImportReport(report);
        setCsvInputText('');
        addToast(`Bulk import completed successfully! Success: ${report.success}`, 'success');
        if (isSubject) {
          fetchMetadata();
        } else if (isQuestion) {
          fetchUsers(); // Refresh related cache
        }
      } else {
        const err = await res.json();
        addToast(err.error || 'Failed to process import rows', 'error');
      }
    } catch (e) {
      addToast('Import processing network error', 'error');
    }
  };

  // Bulk Export user list as CSV downloads
  const exportUsersCSV = (roleToExport: 'STUDENT' | 'TEACHER') => {
    const subset = users.filter(u => u.role === roleToExport);
    if (subset.length === 0) {
      addToast(`No ${roleToExport.toLowerCase()} records in catalog to export`, 'warning');
      return;
    }

    let headers: string[] = [];
    let rows: string[][] = [];

    if (roleToExport === 'STUDENT') {
      headers = ['admissionNo', 'firstName', 'lastName', 'otherName', 'username', 'email', 'phone', 'class', 'arm', 'parentPhone', 'status', 'createdAt'];
      rows = subset.map(u => {
        const sClass = classes.find(c => c.id === u.classId)?.name || '';
        const sArm = arms.find(a => a.id === u.armId)?.name || '';
        return [
          u.admissionNo || '',
          u.firstName || '',
          u.lastName || '',
          u.otherName || '',
          u.username || '',
          u.email || '',
          u.phone || '',
          sClass,
          sArm,
          u.parentPhone || '',
          u.status ? 'Active' : 'Suspended',
          u.createdAt || ''
        ];
      });
    } else {
      headers = ['teacherId', 'firstName', 'lastName', 'otherName', 'username', 'email', 'phone', 'status', 'createdAt'];
      rows = subset.map(u => [
        u.username || '', // teachers use username as teacherId
        u.firstName || '',
        u.lastName || '',
        u.otherName || '',
        u.username || '',
        u.email || '',
        u.phone || '',
        u.status ? 'Active' : 'Suspended',
        u.createdAt || ''
      ]);
    }

    // Convert to CSV string, escaping quotes and commas
    const escapeCsv = (str: any) => {
      const val = str === null || str === undefined ? '' : String(str);
      if (val.includes(',') || val.includes('"') || val.includes('\n')) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    };

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(escapeCsv).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `cbt_export_${roleToExport.toLowerCase()}s.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast(`${roleToExport} records roster exported successfully!`, 'success');
  };

  // Backup trigger
  const handleBackup = () => {
    const link = document.createElement('a');
    link.href = '/api/admin/backup';
    link.setAttribute('download', 'cbt_system_backup.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('Backup downloaded successfully', 'success');
  };

  // Restore DB File Action
  const handleRestoreUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const backupData = JSON.parse(event.target?.result as string);
        const res = await fetch('/api/admin/restore', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ data: backupData })
        });
        if (res.ok) {
          addToast('Database successfully restored from backup package', 'success');
          // Reload settings
          window.location.reload();
        } else {
          const err = await res.json();
          addToast(err.error || 'Invalid restore file structure', 'error');
        }
      } catch (err) {
        addToast('Failed to parse backup JSON file', 'error');
      }
    };
    reader.readAsText(file);
  };

  // Filters search matching
  const filteredUsers = users.filter(u => {
    const matchesSearch = 
      `${u.firstName} ${u.lastName} ${u.username}`.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
      (u.admissionNo && u.admissionNo.toLowerCase().includes(userSearchQuery.toLowerCase()));
    
    if (userRoleFilter === 'ALL') return matchesSearch;
    return matchesSearch && u.role === userRoleFilter;
  });

  return (
    <DashboardLayout sidebarItems={sidebarItems} activeTab={activeTab} onTabChange={setActiveTab}>
      
      {/* Tab Content: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="p-8 space-y-8 max-w-6xl">
          <div>
            <h2 className="text-xl font-bold text-slate-900">System Dashboard</h2>
            <p className="text-xs text-slate-500 font-medium">Real-time status overview of the CBT node</p>
          </div>

          {/* Quick Statistics Widgets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white p-5 border border-slate-200/80 rounded-2xl shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Candidate Registry</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {users.filter(u => u.role === 'STUDENT').length}
                </h3>
              </div>
              <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                <Users size={20} />
              </div>
            </div>

            <div className="bg-white p-5 border border-slate-200/80 rounded-2xl shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Academic Staff</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {users.filter(u => u.role === 'TEACHER').length}
                </h3>
              </div>
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                <ShieldCheck size={20} />
              </div>
            </div>

            <div className="bg-white p-5 border border-slate-200/80 rounded-2xl shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Classes Configured</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">{classes.length}</h3>
              </div>
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                <Layers size={20} />
              </div>
            </div>

            <div className="bg-white p-5 border border-slate-200/80 rounded-2xl shadow-sm flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active Subjects</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">{subjects.length}</h3>
              </div>
              <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
                <BookOpen size={20} />
              </div>
            </div>
          </div>

          {/* Quick Setup Check & Backup Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Quick backup */}
            <div className="bg-white p-6 border border-slate-200/80 rounded-2xl shadow-sm flex flex-col justify-between">
              <div className="space-y-2">
                <h3 className="font-bold text-slate-900">Database & State Maintenance</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Protect and backup student enrollment catalogs, test question banks, and completed result sets. Keep backups secure to restore in case of local server power fluctuations.
                </p>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={handleBackup}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  <Download size={14} /> Download Backup Package
                </button>
                <label className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl border border-slate-200 transition-all cursor-pointer">
                  <Upload size={14} /> Upload & Restore
                  <input type="file" accept=".json" onChange={handleRestoreUpload} className="hidden" />
                </label>
              </div>
            </div>

            {/* Quick overview logs */}
            <div className="bg-white p-6 border border-slate-200/80 rounded-2xl shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-900">Recent Terminal Activity</h3>
                <button onClick={fetchLogs} className="text-slate-400 hover:text-slate-700 transition-colors p-1 rounded-lg">
                  <RefreshCw size={14} />
                </button>
              </div>
              <div className="space-y-3 max-h-[180px] overflow-y-auto pr-1">
                {logs.slice(0, 4).map((log) => (
                  <div key={log.id} className="text-xs p-2.5 bg-slate-50 border border-slate-150 rounded-xl flex flex-col gap-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-700 uppercase tracking-wider text-[9px] px-1.5 py-0.5 bg-slate-200/60 rounded">
                        {log.action}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-slate-600 font-medium leading-tight">{log.details}</p>
                    <p className="text-[9px] text-slate-400 font-mono">Operator: {log.username} ({log.role})</p>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Tab Content: STRUCTURE */}
      {activeTab === 'structure' && (
        <div className="p-8 space-y-8 max-w-6xl">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Institutional School Structure</h2>
            <p className="text-xs text-slate-500 font-medium">Define Classes, Subject registers, and Arms to host tests</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* CLASSES Column */}
            <div className="bg-white p-5 border border-slate-200/80 rounded-2xl shadow-sm flex flex-col">
              <h3 className="font-bold text-sm text-slate-900 mb-4 flex items-center justify-between">
                <span>Classes ({classes.length})</span>
                <Layers size={16} className="text-[#2563EB]" />
              </h3>

              <form onSubmit={handleCreateClass} className="flex gap-2 mb-4">
                <input
                  type="text"
                  placeholder="e.g. JSS 1, SS 3"
                  value={classFormName}
                  onChange={(e) => setClassFormName(e.target.value)}
                  className="flex-1 px-3 py-1.5 border border-slate-200 bg-slate-50 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                />
                <button type="submit" className="px-3 bg-[#2563EB] text-white rounded-xl text-xs font-semibold cursor-pointer">
                  Add
                </button>
              </form>

              <div className="flex-1 space-y-2 overflow-y-auto max-h-[300px] pr-1">
                {classes.map((c) => (
                  <div key={c.id} className="p-2.5 border border-slate-150 rounded-xl flex items-center justify-between hover:bg-slate-50">
                    <span className="text-xs font-bold text-slate-800">{c.name}</span>
                    <button onClick={() => handleDeleteClass(c.id)} className="text-slate-400 hover:text-red-600 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* SUBJECTS Column */}
            <div className="bg-white p-5 border border-slate-200/80 rounded-2xl shadow-sm flex flex-col">
              <h3 className="font-bold text-sm text-slate-900 mb-4 flex items-center justify-between">
                <span>Subjects ({subjects.length})</span>
                <BookOpen size={16} className="text-amber-500" />
              </h3>

              <form onSubmit={handleCreateSubject} className="space-y-2 mb-4">
                <input
                  type="text"
                  placeholder="Subject Name (e.g. Mathematics)"
                  value={subjectFormName}
                  onChange={(e) => setSubjectFormName(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 bg-slate-50 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Subject Code"
                    value={subjectFormCode}
                    onChange={(e) => setSubjectFormCode(e.target.value)}
                    className="flex-1 px-3 py-1.5 border border-slate-200 bg-slate-50 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                  />
                  <button type="submit" className="px-3 bg-[#2563EB] text-white rounded-xl text-xs font-semibold cursor-pointer">
                    Add
                  </button>
                </div>
              </form>

              <div className="flex-1 space-y-2 overflow-y-auto max-h-[300px] pr-1">
                {subjects.map((s) => (
                  <div key={s.id} className="p-2.5 border border-slate-150 rounded-xl flex items-center justify-between hover:bg-slate-50">
                    <div>
                      <p className="text-xs font-bold text-slate-800">{s.name}</p>
                      {s.code && <p className="text-[10px] text-slate-400 font-mono">{s.code}</p>}
                    </div>
                    <button onClick={() => handleDeleteSubject(s.id)} className="text-slate-400 hover:text-red-600 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* ARMS Column */}
            <div className="bg-white p-5 border border-slate-200/80 rounded-2xl shadow-sm flex flex-col">
              <h3 className="font-bold text-sm text-slate-900 mb-4 flex items-center justify-between">
                <span>Arms ({arms.length})</span>
                <Layers size={16} className="text-emerald-500" />
              </h3>

              <form onSubmit={handleCreateArm} className="flex gap-2 mb-4">
                <input
                  type="text"
                  placeholder="e.g. Arm A, Arm B, Gold"
                  value={armFormName}
                  onChange={(e) => setArmFormName(e.target.value)}
                  className="flex-1 px-3 py-1.5 border border-slate-200 bg-slate-50 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                />
                <button type="submit" className="px-3 bg-[#2563EB] text-white rounded-xl text-xs font-semibold cursor-pointer">
                  Add
                </button>
              </form>

              <div className="flex-1 space-y-2 overflow-y-auto max-h-[300px] pr-1">
                {arms.map((a) => (
                  <div key={a.id} className="p-2.5 border border-slate-150 rounded-xl flex items-center justify-between hover:bg-slate-50">
                    <span className="text-xs font-bold text-slate-800">{a.name}</span>
                    <button onClick={() => handleDeleteArm(a.id)} className="text-slate-400 hover:text-red-600 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Tab Content: TEACHER ASSIGNMENTS */}
      {activeTab === 'assignments' && (
        <div className="p-8 space-y-8 max-w-6xl">
          {/* ACADEMIC HIERARCHY ARCHITECTURE BANNER */}
          <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white rounded-2xl p-6 shadow-md border border-blue-800/40">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-blue-300 bg-blue-950/80 px-2.5 py-1 rounded-full border border-blue-700/60">
                  Strict Academic Workflow Architecture
                </span>
                <h2 className="text-xl font-black mt-2 text-white flex flex-wrap items-center gap-2">
                  <span className="bg-blue-600/30 px-2.5 py-0.5 rounded-lg border border-blue-500/30">1. School</span>
                  <span className="text-blue-400">➔</span>
                  <span className="bg-blue-600/30 px-2.5 py-0.5 rounded-lg border border-blue-500/30">2. Class</span>
                  <span className="text-blue-400">➔</span>
                  <span className="bg-indigo-600/30 px-2.5 py-0.5 rounded-lg border border-indigo-500/30">3. Subject</span>
                  <span className="text-indigo-400">➔</span>
                  <span className="bg-amber-500/30 text-amber-200 px-2.5 py-0.5 rounded-lg border border-amber-400/40">4. Teacher</span>
                </h2>
                <p className="text-xs text-blue-200 mt-2 max-w-3xl leading-relaxed">
                  Academic hierarchy rule: Subjects must be allocated to student classes first (Step 1) before they can be assigned to an academic instructor (Step 2 or directly in the teacher's profile).
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="bg-white/10 backdrop-blur-xs rounded-xl px-4 py-3 border border-white/15 text-center">
                  <span className="text-xl font-black text-white block">{classSubjects.length}</span>
                  <span className="text-[10px] text-blue-200 uppercase font-bold tracking-wider">Class Curriculum Links</span>
                </div>
                <div className="bg-white/10 backdrop-blur-xs rounded-xl px-4 py-3 border border-white/15 text-center">
                  <span className="text-xl font-black text-amber-300 block">{assignments.length}</span>
                  <span className="text-[10px] text-blue-200 uppercase font-bold tracking-wider">Teacher Assignments</span>
                </div>
              </div>
            </div>
          </div>

          {/* STEP 1: CLASS CURRICULUM ALLOCATION (School -> Class -> Subject) */}
          <div className="bg-white p-6 border border-blue-100 rounded-2xl shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                  Hierarchy Phase 1
                </span>
                <h3 className="font-bold text-base text-slate-900 mt-1">Class Curriculum Allocations (School ➔ Class ➔ Subject)</h3>
                <p className="text-xs text-slate-500 font-medium">Define which subjects are offered and taught in each class</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Form to allocate subjects to a class */}
              <form onSubmit={handleAllocateCurriculum} className="space-y-4 bg-slate-50/70 p-4 rounded-xl border border-slate-200/70">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">1. Select Target Class</label>
                  <select
                    value={selectedCurriculumClass}
                    onChange={(e) => setSelectedCurriculumClass(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-[#2563EB]"
                  >
                    <option value="">-- Choose Class --</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">2. Target Stream / Arm Scope</label>
                  <select
                    value={selectedCurriculumArm}
                    onChange={(e) => setSelectedCurriculumArm(e.target.value)}
                    className="w-full px-3 py-2 bg-blue-50/70 border border-blue-200 text-blue-950 rounded-xl text-xs font-semibold outline-none focus:border-[#2563EB]"
                  >
                    <option value="ALL">🌐 General Subject (All Streams Take This)</option>
                    {arms.map(a => (
                      <option key={a.id} value={a.id}>🎯 Stream {a.name} Only (Specific Subject)</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-700">3. Select Curriculum Subjects</label>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedCurriculumSubjects.length === subjects.length) setSelectedCurriculumSubjects([]);
                        else setSelectedCurriculumSubjects(subjects.map(s => s.id));
                      }}
                      className="text-[10px] font-bold text-[#2563EB] hover:underline"
                    >
                      {selectedCurriculumSubjects.length === subjects.length ? 'Clear All' : 'Select All'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto border border-slate-200 p-2.5 rounded-xl bg-white">
                    {subjects.map(s => {
                      const isAlreadyAllocated = selectedCurriculumClass && classSubjects.some(cs => 
                        cs.classId === selectedCurriculumClass && 
                        cs.subjectId === s.id && 
                        (selectedCurriculumArm === 'ALL' ? (cs.isGeneral || !cs.armId) : cs.armId === selectedCurriculumArm)
                      );
                      return (
                        <label key={s.id} className="flex items-center justify-between p-1.5 rounded hover:bg-slate-50 cursor-pointer select-none text-xs">
                          <span className="flex items-center gap-2 font-medium text-slate-700">
                            <input
                              type="checkbox"
                              checked={selectedCurriculumSubjects.includes(s.id)}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedCurriculumSubjects([...selectedCurriculumSubjects, s.id]);
                                else setSelectedCurriculumSubjects(selectedCurriculumSubjects.filter(id => id !== s.id));
                              }}
                              className="rounded text-blue-600 focus:ring-blue-500"
                            />
                            {s.name} {s.code ? `(${s.code})` : ''}
                          </span>
                          {isAlreadyAllocated && (
                            <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                              Active
                            </span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isAllocatingCurriculum || !selectedCurriculumClass || selectedCurriculumSubjects.length === 0}
                  className="w-full py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <BookOpen size={14} />
                  {isAllocatingCurriculum ? 'Allocating...' : 'Allocate Subjects to Class/Stream'}
                </button>
              </form>

              {/* Class-Subjects Allocation Matrix */}
              <div className="lg:col-span-2 space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {classes.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No classes configured in school registry.</p>
                ) : (
                  classes.map(cls => {
                    const allocated = classSubjects.filter(cs => cs.classId === cls.id);
                    return (
                      <div key={cls.id} className="p-3.5 border border-slate-200 rounded-xl bg-white shadow-xs">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-xs text-slate-900">{cls.name}</span>
                            {/* Streams in this class */}
                            {arms.length > 0 && (
                              <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                Streams: {arms.map(a => a.name).join(', ')}
                              </span>
                            )}
                            <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
                              {allocated.length} Subjects
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCurriculumClass(cls.id);
                              setSelectedCurriculumSubjects(subjects.map(s => s.id));
                            }}
                            className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                          >
                            + Allocate More
                          </button>
                        </div>

                        {allocated.length === 0 ? (
                          <p className="text-[11px] text-amber-600 bg-amber-50/70 p-2 rounded-lg border border-amber-200/60 font-medium">
                            No subjects allocated yet. Instructors cannot be assigned to this class until subjects are allocated.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {allocated.map(cs => {
                              const isStreamSpecific = !cs.isGeneral && !!cs.armId;
                              const armName = arms.find(a => a.id === cs.armId)?.name;
                              return (
                                <span
                                  key={cs.id || `${cs.classId}-${cs.subjectId}-${cs.armId || 'gen'}`}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                                    isStreamSpecific
                                      ? 'bg-purple-50 text-purple-800 border-purple-200'
                                      : 'bg-blue-50 text-blue-800 border-blue-200'
                                  }`}
                                >
                                  {isStreamSpecific && (
                                    <span className="text-[10px] font-bold uppercase bg-purple-200 text-purple-900 px-1 rounded">
                                      Stream {armName || cs.armId}
                                    </span>
                                  )}
                                  {cs.subjectName}
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveClassSubject(cs.classId, cs.subjectId, cs.armId)}
                                    className="text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                                    title="Remove from class curriculum"
                                  >
                                    <X size={12} />
                                  </button>
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* STEP 2: TEACHER ASSIGNMENTS (Class -> Subject -> Teacher) */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  Hierarchy Phase 2
                </span>
                <h3 className="font-bold text-base text-slate-900 mt-1">Instructor Allocation Engine (Class ➔ Subject ➔ Teacher)</h3>
                <p className="text-xs text-slate-500 font-medium">
                  Assign active teachers to class subjects (only curriculum-allocated subjects for selected classes are eligible)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Bulk Assignment Form */}
              <div className="bg-white p-6 border border-slate-200/80 rounded-2xl shadow-sm space-y-5 h-fit">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Bulk Instructor Assignment</h3>
                  <p className="text-[11px] text-slate-400 font-medium mt-0.5">Enforces single-teacher-per-subject in each class</p>
                </div>

                <form onSubmit={handleBulkAssign} className="space-y-4">
                  {/* Select Teacher */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 block">1. Select Academic Instructor</label>
                    <select
                      value={selectedAssignTeacher}
                      onChange={(e) => setSelectedAssignTeacher(e.target.value)}
                      required
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                    >
                      <option value="">-- Choose Instructor --</option>
                      {users.filter(u => u.role === 'TEACHER').map(t => (
                        <option key={t.id} value={t.id}>
                          {t.lastName}, {t.firstName} ({t.username})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Select Classes */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-600">2. Select Classes</label>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedAssignClasses.length === classes.length) setSelectedAssignClasses([]);
                          else setSelectedAssignClasses(classes.map(c => c.id));
                        }}
                        className="text-[10px] font-bold text-[#2563EB] hover:underline"
                      >
                        {selectedAssignClasses.length === classes.length ? 'Clear All' : 'Select All'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto border border-slate-100 p-3 rounded-xl bg-slate-50">
                      {classes.map(c => (
                        <label key={c.id} className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={selectedAssignClasses.includes(c.id)}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedAssignClasses([...selectedAssignClasses, c.id]);
                              else setSelectedAssignClasses(selectedAssignClasses.filter(id => id !== c.id));
                            }}
                            className="rounded text-blue-600 focus:ring-blue-500"
                          />
                          {c.name}
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Target Stream Scope */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 block">3. Target Stream / Arm Scope</label>
                    <select
                      value={selectedAssignArm}
                      onChange={(e) => setSelectedAssignArm(e.target.value)}
                      className="w-full px-3 py-2 bg-purple-50/70 border border-purple-200 text-purple-950 rounded-xl text-xs font-semibold outline-none focus:border-[#2563EB]"
                    >
                      <option value="ALL">All Streams (General Allocation)</option>
                      {arms.map(a => (
                        <option key={a.id} value={a.id}>Stream {a.name} Only</option>
                      ))}
                    </select>
                  </div>

                  {/* Select Subjects (Hierarchically filtered to subjects allocated to selected classes & stream) */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-600">4. Select Class-Allocated Subjects</label>
                      {selectedAssignClasses.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const eligibleIds = subjects
                              .filter(s => {
                                const allocatedInAny = classSubjects.some(cs => 
                                  selectedAssignClasses.includes(cs.classId) && 
                                  cs.subjectId === s.id &&
                                  (selectedAssignArm === 'ALL' ? (cs.isGeneral || !cs.armId) : (cs.isGeneral || !cs.armId || cs.armId === selectedAssignArm))
                                );
                                return classSubjects.length === 0 || allocatedInAny;
                              })
                              .map(s => s.id);
                            if (selectedAssignSubjects.length === eligibleIds.length) setSelectedAssignSubjects([]);
                            else setSelectedAssignSubjects(eligibleIds);
                          }}
                          className="text-[10px] font-bold text-[#2563EB] hover:underline"
                        >
                          Select All Eligible
                        </button>
                      )}
                    </div>

                    {selectedAssignClasses.length === 0 ? (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-400 italic">
                        Select at least one class above to view eligible subjects.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-1.5 max-h-40 overflow-y-auto border border-slate-100 p-2.5 rounded-xl bg-slate-50">
                        {subjects
                          .filter(s => {
                            // If classSubjects are configured, only show subjects allocated to at least one selected class and stream
                            const isAllocated = classSubjects.some(cs => 
                              selectedAssignClasses.includes(cs.classId) && 
                              cs.subjectId === s.id &&
                              (selectedAssignArm === 'ALL' ? (cs.isGeneral || !cs.armId) : (cs.isGeneral || !cs.armId || cs.armId === selectedAssignArm))
                            );
                            return classSubjects.length === 0 || isAllocated;
                          })
                          .map(s => (
                            <label key={s.id} className="flex items-center justify-between p-1 rounded hover:bg-white cursor-pointer select-none text-xs font-semibold text-slate-700">
                              <span className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={selectedAssignSubjects.includes(s.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) setSelectedAssignSubjects([...selectedAssignSubjects, s.id]);
                                    else setSelectedAssignSubjects(selectedAssignSubjects.filter(id => id !== s.id));
                                  }}
                                  className="rounded text-blue-600 focus:ring-blue-500"
                                />
                                {s.name}
                              </span>
                              <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded">
                                Allocated
                              </span>
                            </label>
                          ))}
                        {subjects.filter(s => classSubjects.length === 0 || classSubjects.some(cs => 
                          selectedAssignClasses.includes(cs.classId) && 
                          cs.subjectId === s.id &&
                          (selectedAssignArm === 'ALL' ? (cs.isGeneral || !cs.armId) : (cs.isGeneral || !cs.armId || cs.armId === selectedAssignArm))
                        )).length === 0 && (
                          <div className="p-2 text-center text-amber-700 text-xs font-medium bg-amber-50 rounded">
                            No subjects have been allocated to the selected class(es) for this stream yet. Allocate them in Step 1 above.
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={!selectedAssignTeacher || selectedAssignClasses.length === 0 || selectedAssignSubjects.length === 0}
                    className="w-full py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Authorize Bulk Allocations
                  </button>
                </form>
              </div>

              {/* Active Assignments List */}
              <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm flex flex-col lg:col-span-2 overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Current Instructor Assignments Directory</h3>
                    <p className="text-[11px] text-slate-400 font-medium">School ➔ Class ➔ Subject ➔ Teacher Authorizations</p>
                  </div>
                  <span className="text-xs font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
                    {assignments.length} Total
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="p-4">Academic Staff</th>
                        <th className="p-4">Assigned Class</th>
                        <th className="p-4">Stream Scope</th>
                        <th className="p-4">Assigned Subject</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {assignments.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-400 font-medium">
                            No active academic assignments found. Use the Bulk Assignment Engine to allocate classes and subjects to teachers.
                          </td>
                        </tr>
                      ) : (
                        assignments.map((assign) => (
                          <tr key={assign.id} className="hover:bg-slate-50/50">
                            <td className="p-4 font-bold text-slate-800">
                              {assign.isUnassigned || assign.teacherName === 'Pending Teacher Allocation' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  <AlertTriangle size={11} className="text-amber-600" /> Pending Teacher Allocation
                                </span>
                              ) : (
                                assign.teacherName
                              )}
                            </td>
                            <td className="p-4 font-semibold text-slate-600">{assign.className}</td>
                            <td className="p-4">
                              {assign.armId ? (
                                <span className="font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded text-[11px]">
                                  Stream {arms.find(a => a.id === assign.armId)?.name || assign.armId}
                                </span>
                              ) : (
                                <span className="font-medium text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-[11px]">
                                  All Streams
                                </span>
                              )}
                            </td>
                            <td className="p-4 font-semibold text-indigo-600">{assign.subjectName}</td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => handleDeleteAssignment(assign.id)}
                                className="text-slate-400 hover:text-red-600 p-1 rounded transition-colors cursor-pointer"
                                title="Revoke teacher assignment"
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

            </div>
          </div>
        </div>
      )}

      {/* Tab Content: STUDY GROUPS & EMERGENCY LOCKDOWN */}
      {activeTab === 'groups' && (
        <div className="p-8 space-y-8 max-w-6xl animate-fade-in">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Users className="text-blue-600" size={22} />
                Study Groups & Institutional Lockdown Control
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Monitor all class subject groups, oversee teacher leadership, and enforce exam malpractice prevention.
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleToggleAllGroupsSuspension(true)}
                disabled={isTogglingAllGroups}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Lock size={13} />
                {isTogglingAllGroups ? 'Processing...' : 'Suspend All Groups (Exam Lockdown)'}
              </button>
              <button
                onClick={() => handleToggleAllGroupsSuspension(false)}
                disabled={isTogglingAllGroups}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Unlock size={13} />
                Reactivate All Groups
              </button>
            </div>
          </div>

          {/* Malpractice Emergency Warning Card */}
          <div className="p-5 bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-amber-500/10 border border-amber-300/60 rounded-3xl flex items-start gap-4 shadow-xs">
            <div className="p-2.5 bg-amber-500 text-white rounded-2xl shrink-0">
              <ShieldAlert size={20} />
            </div>
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-slate-900">Anti-Malpractice Group Governance Protocol</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                During active examination periods, admins can freeze all study channels with a single click. When suspended, students cannot post messages or share notes. Only the teacher in charge and system administrators retain broadcast permissions.
              </p>
            </div>
          </div>

          {/* Groups Directory Table */}
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Registered Study & Class Groups</h3>
                <p className="text-[11px] text-slate-400 font-medium">{adminGroups.length} channels configured in the database</p>
              </div>
              <button
                onClick={fetchAdminGroups}
                className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw size={12} /> Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="p-4">Group Name</th>
                    <th className="p-4">Class</th>
                    <th className="p-4">Subject</th>
                    <th className="p-4">Teacher In Charge</th>
                    <th className="p-4">Leader / Monitor</th>
                    <th className="p-4">Members</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {isLoadingAdminGroups ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">Loading channels...</td>
                    </tr>
                  ) : adminGroups.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        No active study groups yet. Groups are generated automatically when teachers are assigned to class subjects!
                      </td>
                    </tr>
                  ) : (
                    adminGroups.map((g) => (
                      <tr key={g.id} className="hover:bg-slate-50/50">
                        <td className="p-4 font-bold text-slate-900">{g.name}</td>
                        <td className="p-4 font-semibold text-slate-600">{g.className}</td>
                        <td className="p-4 font-semibold text-indigo-600">{g.subjectName}</td>
                        <td className="p-4 text-slate-800 font-medium">
                          {g.teacherName ? (
                            <span className="text-slate-900 font-semibold">{g.teacherName}</span>
                          ) : (
                            <span className="text-amber-600 font-medium text-[11px]">Unassigned</span>
                          )}
                        </td>
                        <td className="p-4 text-slate-600">{g.leaderName || '—'}</td>
                        <td className="p-4 font-bold text-slate-700">{g.memberCount || 0}</td>
                        <td className="p-4">
                          {g.isSuspended ? (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1 w-fit">
                              <Lock size={10} /> Suspended
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 w-fit">
                              <CheckCircle2 size={10} /> Active
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: CLASS MONITORS */}
      {activeTab === 'monitors' && (
        <div className="p-8 space-y-8 max-w-6xl animate-fade-in">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="text-blue-600" size={22} />
                Class Monitors & Academic Prefects
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Appoint 1 to 2 class monitors per class with automatic channel admin status and custom moderation permissions.
              </p>
            </div>
            
            <button
              onClick={() => setIsAssignMonitorModalOpen(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={13} /> Appoint Class Monitor
            </button>
          </div>

          {/* Policy Information Box */}
          <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-2xl flex items-start gap-3">
            <Users className="text-blue-600 shrink-0 mt-0.5" size={18} />
            <div className="text-xs text-blue-900 space-y-1">
              <p className="font-bold">Class Monitor Institutional Mandate:</p>
              <p className="text-blue-800/80 leading-relaxed">
                Each class must have a minimum of 1 and a maximum of 2 appointed monitors. Appointed monitors automatically inherit admin badges in their class study channels, allowing them to pin notices, moderate inappropriate remarks, and assist teachers.
              </p>
            </div>
          </div>

          {/* Monitors Table */}
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Appointed Class Monitors Directory</h3>
                <p className="text-[11px] text-slate-400 font-medium">Classroom student leaders and moderation authorizations</p>
              </div>
              <button
                onClick={fetchClassMonitors}
                className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw size={12} /> Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="p-4">Assigned Class</th>
                    <th className="p-4">Monitor Name</th>
                    <th className="p-4">Admission No</th>
                    <th className="p-4">Moderation Rights</th>
                    <th className="p-4">Appointed On</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {isLoadingMonitors ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">Loading class monitors...</td>
                    </tr>
                  ) : classMonitors.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        No class monitors appointed yet. Click "+ Appoint Class Monitor" to select students.
                      </td>
                    </tr>
                  ) : (
                    classMonitors.map((m) => (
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
                          <div className="flex flex-wrap gap-1">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              Channel Admin
                            </span>
                            {m.permissions?.canPinMessages && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                                Pin
                              </span>
                            )}
                            {m.permissions?.canDeleteMessages && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                                Delete
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-slate-400 text-[11px]">{new Date(m.createdAt).toLocaleDateString()}</td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => handleRevokeClassMonitor(m.id)}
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
          {isAssignMonitorModalOpen && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-scale-in">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Appoint Class Monitor</h3>
                    <p className="text-[11px] text-slate-400">Classroom leader with automatic channel admin status</p>
                  </div>
                  <button
                    onClick={() => setIsAssignMonitorModalOpen(false)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleAssignClassMonitor} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Select Class *</label>
                    <select
                      required
                      value={monitorClassId}
                      onChange={(e) => {
                        setMonitorClassId(e.target.value);
                        setMonitorStudentId('');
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
                      disabled={!monitorClassId}
                      value={monitorStudentId}
                      onChange={(e) => setMonitorStudentId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600 disabled:opacity-50"
                    >
                      <option value="">-- Choose Student in Class --</option>
                      {students
                        .filter(s => !monitorClassId || s.classId === monitorClassId)
                        .map(s => (
                          <option key={s.id} value={s.id}>
                            {s.lastName}, {s.firstName} ({s.admissionNo || s.username})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-tight">
                    Notice: Each class is restricted to a maximum of 2 monitors. The selected student will be given channel admin permissions in all class study groups.
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAssignMonitorModalOpen(false)}
                      className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingMonitor || !monitorClassId || !monitorStudentId}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-sm cursor-pointer transition-all"
                    >
                      {isSavingMonitor ? 'Appointing...' : 'Confirm Appointment'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab Content: MOCK PRACTICE EXAMS BROADSHEET */}
      {activeTab === 'mockExams' && (
        <div className="p-8 space-y-8 max-w-7xl mx-auto animate-fade-in">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Award className="text-blue-600" size={22} />
                Mock CBT & AI Practice Broadsheet
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Review mock objective practice exams generated by students and teachers, inspect scores, and evaluate performance.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {adminMockExams.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPrintablePaperExam(null);
                    setPrintablePaperExamIds(null);
                    setPrintableMockExam(null);
                    setPrintableMockBatch(adminMockExams);
                  }}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap shrink-0"
                >
                  <Printer size={13} /> Print All Mock Papers ({adminMockExams.length})
                </button>
              )}
              <button
                onClick={fetchAdminMockData}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap shrink-0"
              >
                <RefreshCw size={12} /> Refresh Broadsheet
              </button>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs">
              <p className="text-xs font-bold text-slate-500">Total Mock Exams Created</p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">{adminMockExams.length}</h3>
            </div>
            <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs">
              <p className="text-xs font-bold text-slate-500">Total Student Practice Attempts</p>
              <h3 className="text-2xl font-black text-blue-600 mt-1">{adminMockResults.length}</h3>
            </div>
            <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs">
              <p className="text-xs font-bold text-slate-500">Average Practice Score</p>
              <h3 className="text-2xl font-black text-emerald-600 mt-1">
                {adminMockResults.length > 0 
                  ? Math.round(adminMockResults.reduce((acc, r) => acc + (r.percentage || 0), 0) / adminMockResults.length) + '%' 
                  : '—'}
              </h3>
            </div>
          </div>

          {/* Exams List Table */}
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Generated Mock Exams</h3>
                <p className="text-[11px] text-slate-400 font-medium">Practice papers across all classes and subjects</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="p-4">Exam Title</th>
                    <th className="p-4">Subject</th>
                    <th className="p-4">Creator Role</th>
                    <th className="p-4">Created By</th>
                    <th className="p-4">Questions</th>
                    <th className="p-4">Duration</th>
                    <th className="p-4">Attempts</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {isLoadingMockExams ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">Loading mock exams...</td>
                    </tr>
                  ) : adminMockExams.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        No mock exams created yet. Students and teachers can create AI-assisted practice tests!
                      </td>
                    </tr>
                  ) : (
                    adminMockExams.map((exam) => {
                      const attempts = adminMockResults.filter(r => r.mockExamId === exam.id);
                      return (
                        <tr key={exam.id} className="hover:bg-slate-50/50">
                          <td className="p-4 font-bold text-slate-900">{exam.title}</td>
                          <td className="p-4 font-semibold text-indigo-600">{exam.subjectName}</td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              exam.creatorRole === 'TEACHER' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                            }`}>
                              {exam.creatorRole}
                            </span>
                          </td>
                          <td className="p-4 text-slate-700 font-medium">{exam.creatorName}</td>
                          <td className="p-4 font-bold text-slate-800">{exam.questions?.length || 0} Qs</td>
                          <td className="p-4 text-slate-600">{exam.duration} mins</td>
                          <td className="p-4 font-black text-blue-600">{attempts.length}</td>
                          <td className="p-4 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setPrintablePaperExam(null);
                                  setPrintablePaperExamIds(null);
                                  setPrintableMockBatch(null);
                                  setPrintableMockExam(exam);
                                }}
                                className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-bold rounded-lg transition-all cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                                title="Print this Mock Practice Paper & Marking Scheme"
                              >
                                <Printer size={12} className="text-blue-600" /> Print
                              </button>
                              <button
                                onClick={() => setSelectedMockForReview({ exam, attempts })}
                                className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap"
                              >
                                Inspect Scores
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal: Review Student Attempts on Mock Exam */}
          {selectedMockForReview && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-100 animate-scale-in">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{selectedMockForReview.exam.title}</h3>
                    <p className="text-[11px] text-slate-400">
                      Subject: {selectedMockForReview.exam.subjectName} • Created by: {selectedMockForReview.exam.creatorName}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedMockForReview(null)}
                    className="text-slate-400 hover:text-slate-600 text-lg cursor-pointer"
                  >
                    ×
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                  {selectedMockForReview.attempts.length === 0 ? (
                    <div className="p-12 text-center text-slate-400">
                      No student has completed this practice exam yet.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          <th className="p-3">Candidate</th>
                          <th className="p-3">Class</th>
                          <th className="p-3">Score</th>
                          <th className="p-3">Percentage</th>
                          <th className="p-3">Time Spent</th>
                          <th className="p-3">Submitted At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedMockForReview.attempts.map((att: any) => (
                          <tr key={att.id} className="hover:bg-slate-50/50">
                            <td className="p-3 font-bold text-slate-900">{att.studentName}</td>
                            <td className="p-3 text-slate-600">{att.className}</td>
                            <td className="p-3 font-bold text-blue-600">{att.score} / {att.totalQuestions}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                att.percentage >= 50 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {att.percentage}%
                              </span>
                            </td>
                            <td className="p-3 text-slate-600">{Math.round(att.timeSpent / 60)} mins</td>
                            <td className="p-3 text-slate-400 text-[11px]">{new Date(att.completedAt).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="p-4 border-t border-slate-100 flex justify-end bg-slate-50 rounded-b-3xl">
                  <button
                    onClick={() => setSelectedMockForReview(null)}
                    className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Close Broadsheet
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab Content: RESULTS & BROADSHEETS */}
      {activeTab === 'results' && (
        <div className="p-8 space-y-8 max-w-7xl mx-auto">
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Award className="text-blue-600" size={22} />
                Examination Results & Score Broadsheets
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Official institutional gradebook, candidate performance analytics, and print generation for broadsheets and candidate slips.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  fetchResults();
                  fetchStudents();
                  fetchExams();
                  addToast('Results and candidate records refreshed', 'info');
                }}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                <RefreshCw size={13} /> Refresh
              </button>

              {selectedResultExamId && (
                <>
                  {(() => {
                    const activeExamObj = exams.find(e => e.id === selectedResultExamId);
                    const isExamCompleted = Boolean(activeExamObj?.isCompleted);
                    const isReleased = Boolean(activeExamObj?.resultsReleased);
                    return (
                      <>
                        <button
                          type="button"
                          onClick={() => activeExamObj && handleToggleExamCompleted(activeExamObj.id, isExamCompleted)}
                          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer ${
                            isExamCompleted 
                              ? 'bg-rose-100 hover:bg-rose-200 text-rose-800 border border-rose-300' 
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                          title={isExamCompleted 
                            ? 'This exam is marked COMPLETED & CLOSED. Candidates can review answers. Click to re-open for candidate sessions.' 
                            : 'Mark exam as COMPLETED & CLOSED. This closes the exam entirely so no one can take it again, and unlocks answer review for candidates.'}
                        >
                          {isExamCompleted ? <Lock size={13} /> : <CheckCircle2 size={13} />}
                          {isExamCompleted ? 'Exam Closed (Reopen)' : 'Mark Exam as Completed'}
                        </button>

                        <button
                          type="button"
                          onClick={() => activeExamObj && setReleaseModalExam(activeExamObj)}
                          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer border ${
                            isReleased
                              ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white border-transparent'
                          }`}
                          title={isReleased ? 'Manage or hold back released results' : 'Configure and release examination results to candidates'}
                        >
                          {isReleased ? <EyeOff size={13} /> : <Send size={13} />}
                          {isReleased ? 'Results Released (Manage)' : 'Release Results'}
                        </button>
                      </>
                    );
                  })()}
                  <button
                    type="button"
                    onClick={() => {
                      const activeExamObj = exams.find(e => e.id === selectedResultExamId);
                      if (activeExamObj) {
                        setPrintablePaperExamIds(null);
                        setPrintableMockExam(null);
                        setPrintableMockBatch(null);
                        setPrintablePaperExam(activeExamObj);
                      }
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
                  >
                    <Printer size={13} className="text-blue-600" /> Print Paper
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const activeExamObj = exams.find(e => e.id === selectedResultExamId);
                      if (activeExamObj) handlePrintLedger(activeExamObj);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                  >
                    <Printer size={13} /> Print Score Ledger
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const activeExamObj = exams.find(e => e.id === selectedResultExamId);
                      if (activeExamObj) handlePrintBulk(activeExamObj);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                  >
                    <Printer size={13} /> Print All Slips ({results.filter(r => String(r.examId) === String(selectedResultExamId) && (r.status === 'submitted' || r.status === 'completed')).length})
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Filtering and Selector Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="flex-1 w-full md:w-auto flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Select Examination Paper
                </label>
                <select
                  value={selectedResultExamId}
                  onChange={(e) => setSelectedResultExamId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none cursor-pointer focus:border-blue-500"
                >
                  <option value="">-- Choose Examination Paper to View Broadsheet --</option>
                  {exams.map(e => {
                    const completedCount = results.filter(r => String(r.examId) === String(e.id) && (r.status === 'submitted' || r.status === 'completed')).length;
                    return (
                      <option key={e.id} value={e.id}>
                        {e.title} ({completedCount} Completed Candidates) • {e.term || 'First Term'} {e.session || ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              {selectedResultExamId && (
                <>
                  <div className="w-full sm:w-48">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Filter Class
                    </label>
                    <select
                      value={resultClassFilter}
                      onChange={(e) => setResultClassFilter(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none cursor-pointer"
                    >
                      <option value="">All Classes</option>
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="w-full sm:w-56">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Search Candidate
                    </label>
                    <div className="relative">
                      <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Name or Admission No..."
                        value={resultSearchQuery}
                        onChange={(e) => setResultSearchQuery(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* If Exam is Selected */}
          {selectedResultExamId ? (
            (() => {
              const activeExamObj = exams.find(e => e.id === selectedResultExamId);
              const examResultRecords = results.filter(r => String(r.examId) === String(selectedResultExamId) && (r.status === 'submitted' || r.status === 'completed'));
              
              const filteredRecords = examResultRecords.filter(r => {
                const student = students.find(s => s.id === r.studentId);
                if (resultClassFilter && student && student.classId !== resultClassFilter) {
                  return false;
                }
                if (resultSearchQuery.trim()) {
                  const q = resultSearchQuery.toLowerCase();
                  const name = (student ? `${student.firstName} ${student.lastName} ${student.otherName || ''}` : (r.studentName || '')).toLowerCase();
                  const adm = (student?.admissionNo || r.admissionNo || '').toLowerCase();
                  if (!name.includes(q) && !adm.includes(q)) return false;
                }
                return true;
              });

              if (examResultRecords.length === 0) {
                return (
                  <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center max-w-lg mx-auto shadow-sm">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
                      <AlertTriangle size={24} />
                    </div>
                    <h3 className="font-bold text-slate-800 text-sm">No Candidate Results Submitted Yet</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      No candidates have completed or submitted answers for "{activeExamObj?.title}". As soon as students finish testing, their scores and proctoring metrics will populate here automatically.
                    </p>
                  </div>
                );
              }

              // Compute Statistical Metrics
              const totalCandidates = examResultRecords.length;
              const avgScore = examResultRecords.reduce((acc, curr) => acc + curr.score, 0) / (totalCandidates || 1);
              const maxPossible = examResultRecords[0]?.totalPossible || 1;
              const avgPercentage = (avgScore / maxPossible) * 100;
              const passMark = schoolSettings?.passMark || 50;
              const passedCount = examResultRecords.filter(r => ((r.score / (r.totalPossible || 1)) * 100) >= passMark).length;
              const passRate = (passedCount / totalCandidates) * 100;
              const highestScore = Math.max(...examResultRecords.map(r => r.score));
              const lowestScore = Math.min(...examResultRecords.map(r => r.score));

              return (
                <div className="space-y-6">
                  {/* Aggregated Statistical Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Candidates Tested</p>
                      <h4 className="text-2xl font-black text-slate-900 mt-1">{totalCandidates}</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Submissions Recorded</p>
                    </div>

                    <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Class Average</p>
                      <h4 className="text-2xl font-black text-blue-600 mt-1">{avgPercentage.toFixed(1)}%</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5 font-medium">{avgScore.toFixed(1)} / {maxPossible} marks</p>
                    </div>

                    <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pass Rate</p>
                      <h4 className="text-2xl font-black text-emerald-600 mt-1">{passRate.toFixed(1)}%</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5 font-medium">{passedCount} Passed (≥{passMark}%)</p>
                    </div>

                    <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Highest Score</p>
                      <h4 className="text-2xl font-black text-emerald-600 mt-1">{highestScore}</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5 font-medium">{((highestScore / maxPossible) * 100).toFixed(1)}% Score</p>
                    </div>

                    <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm col-span-2 md:col-span-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Lowest Score</p>
                      <h4 className="text-2xl font-black text-rose-600 mt-1">{lowestScore}</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5 font-medium">{((lowestScore / maxPossible) * 100).toFixed(1)}% Score</p>
                    </div>
                  </div>

                  {/* Results Data Table */}
                  <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                    <div className="p-4 border-b border-slate-100 flex justify-between items-center flex-wrap gap-2">
                      <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                        Candidate Grade Ledger ({filteredRecords.length} Shown)
                      </h3>
                      <span className="text-[10px] font-mono text-slate-400">
                        Examination: {activeExamObj?.title} • {activeExamObj?.term || 'First Term'} {activeExamObj?.session || ''}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
                            <th className="p-3.5 pl-5">#</th>
                            <th className="p-3.5">Admission No</th>
                            <th className="p-3.5">Candidate Name</th>
                            <th className="p-3.5">Class / Arm</th>
                            <th className="p-3.5">Score Achieved</th>
                            <th className="p-3.5">Percentage & Grade</th>
                            <th className="p-3.5">Outcome</th>
                            <th className="p-3.5">Proctor Violations</th>
                            <th className="p-3.5">Submission Time</th>
                            <th className="p-3.5 pr-5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {filteredRecords.map((r, index) => {
                            const student = students.find(s => s.id === r.studentId);
                            const stuClass = classes.find(c => c.id === student?.classId);
                            const stuArm = arms.find(a => a.id === student?.armId);
                            const percentage = (r.score / (r.totalPossible || 1)) * 100;
                            const isPass = percentage >= passMark;
                            const letterGrade = percentage >= 75 ? 'A' : percentage >= 65 ? 'B' : percentage >= 50 ? 'C' : percentage >= 40 ? 'D' : 'F';

                            return (
                              <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                                <td className="p-3.5 pl-5 font-mono text-slate-400 text-[11px]">{index + 1}</td>
                                <td className="p-3.5 font-mono font-bold text-slate-800">
                                  {student?.admissionNo || r.admissionNo || 'N/A'}
                                </td>
                                <td className="p-3.5 font-bold text-slate-900">
                                  {student ? `${student.lastName}, ${student.firstName} ${student.otherName || ''}` : (r.studentName || 'Student #' + r.studentId)}
                                </td>
                                <td className="p-3.5 text-slate-600 font-medium">
                                  {stuClass?.name || 'Class'}{stuArm?.name ? ` - ${stuArm.name}` : ''}
                                </td>
                                <td className="p-3.5 font-black text-slate-900">
                                  {r.score} <span className="text-[10px] font-normal text-slate-400">/ {r.totalPossible}</span>
                                </td>
                                <td className="p-3.5">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-bold">{percentage.toFixed(1)}%</span>
                                    <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                                      letterGrade === 'A' ? 'bg-emerald-100 text-emerald-800' :
                                      letterGrade === 'B' ? 'bg-blue-100 text-blue-800' :
                                      letterGrade === 'C' ? 'bg-indigo-100 text-indigo-800' :
                                      letterGrade === 'D' ? 'bg-amber-100 text-amber-800' :
                                      'bg-rose-100 text-rose-800'
                                    }`}>
                                      {letterGrade}
                                    </span>
                                  </div>
                                </td>
                                <td className="p-3.5">
                                  <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                                    isPass ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                                  }`}>
                                    {isPass ? 'PASS' : 'FAIL'}
                                  </span>
                                </td>
                                <td className="p-3.5">
                                  {r.violations > 0 ? (
                                    <div className="space-y-1">
                                      <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 inline-block">
                                        {r.violations} Violations
                                      </span>
                                      {r.malpracticeDecision && (
                                        <div>
                                          <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                                            r.malpracticeDecision === 'FAILED'
                                              ? 'bg-red-600 text-white'
                                              : 'bg-emerald-600 text-white'
                                          }`}>
                                            {r.malpracticeDecision === 'FAILED' ? 'Disqualified' : 'Reseat Allowed'}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-[10px] font-medium text-slate-400">0 Flags</span>
                                  )}
                                </td>
                                <td className="p-3.5 text-slate-500 text-[11px]">
                                  {new Date(r.submittedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} • {new Date(r.submittedAt).toLocaleDateString('en-GB')}
                                </td>
                                <td className="p-3.5 pr-5 text-right">
                                  <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                    <button
                                      type="button"
                                      onClick={() => handlePrintSlip(r, activeExamObj)}
                                      className="px-2.5 py-1 text-[11px] font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1"
                                    >
                                      <Printer size={11} /> Print Slip
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenMalpracticeModal(r)}
                                      className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 ${
                                        r.malpracticeDecision === 'FAILED'
                                          ? 'text-red-700 bg-red-100 border border-red-300'
                                          : r.malpracticeDecision === 'RESEAT_ALLOWED'
                                          ? 'text-emerald-700 bg-emerald-100 border border-emerald-300'
                                          : r.violations > 0
                                          ? 'text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200'
                                          : 'text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200'
                                      }`}
                                      title="Review violation logs and take malpractice disciplinary decision"
                                    >
                                      <ShieldAlert size={11} />
                                      {r.malpracticeDecision ? `Action: ${r.malpracticeDecision}` : 'Malpractice Decision'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenRetakeModal(r, activeExamObj, student)}
                                      className="px-2.5 py-1 text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1"
                                      title="Permit this candidate to retake the examination"
                                    >
                                      <RotateCcw size={11} /> Allow Retake
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : (
            /* When no exam is selected: overview grid */
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Scheduled Examinations Catalog ({exams.length})
                </h3>
                <span className="text-xs text-slate-400">Click any exam paper to view results and print broadsheets</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {exams.map((e) => {
                  const completedCount = results.filter(r => String(r.examId) === String(e.id) && (r.status === 'submitted' || r.status === 'completed')).length;
                  const subjObj = subjects.find(s => s.id === e.subjectId);
                  const classObj = classes.find(c => c.id === e.classId);

                  return (
                    <div
                      key={e.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-blue-300 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2 mb-2">
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                            {subjObj?.name || 'General Subject'}
                          </span>
                          <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                            {e.term || 'First Term'} {e.session || ''}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm">{e.title}</h4>
                        <p className="text-xs text-slate-500 mt-1">
                          Class: <span className="font-semibold text-slate-700">{classObj?.name || 'All Classes'}</span>
                        </p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-slate-100 flex justify-between items-center gap-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400">Tested Candidates</p>
                          <p className="text-sm font-black text-slate-900">{completedCount} Completed</p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setPrintablePaperExamIds(null);
                              setPrintableMockExam(null);
                              setPrintableMockBatch(null);
                              setPrintablePaperExam(e);
                            }}
                            className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                            title="Print Question Paper"
                          >
                            <Printer size={13} className="text-blue-600" /> Paper
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedResultExamId(e.id)}
                            className="px-3 py-1.5 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm transition-all cursor-pointer"
                          >
                            <FileSpreadsheet size={13} /> Broadsheet
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab Content: USERS CATALOG */}
      {activeTab === 'users' && (
        <div className="p-8 space-y-8 max-w-6xl">
          <div className="flex justify-between items-end">
            <div>
              <h2 className="text-xl font-bold text-slate-900">User Registry Control</h2>
              <p className="text-xs text-slate-500 font-medium">Create and manage students, teachers, and system administrators</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => exportUsersCSV('STUDENT')}
                className="flex items-center gap-1.5 px-3 py-2.5 text-xs font-bold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                <Download size={14} /> Export Students (CSV)
              </button>
              <button
                onClick={() => exportUsersCSV('TEACHER')}
                className="flex items-center gap-1.5 px-3 py-2.5 text-xs font-bold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                <Download size={14} /> Export Teachers (CSV)
              </button>
              <button
                onClick={() => handleOpenUserModal()}
                className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl shadow-sm transition-all cursor-pointer"
              >
                <Plus size={14} /> Register New Account
              </button>
            </div>
          </div>

          {/* Filtering Workspace */}
          <div className="bg-white p-4 border border-slate-200 rounded-2xl flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Search size={14} />
              </span>
              <input
                type="text"
                placeholder="Search by surname, first name, ID, or login username..."
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 border border-slate-200 bg-slate-50 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
              />
            </div>
            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 bg-slate-50 rounded-xl text-xs font-bold outline-none cursor-pointer"
            >
              <option value="ALL">All Roles</option>
              <option value="STUDENT">Students</option>
              <option value="TEACHER">Teachers</option>
              <option value="LIBRARIAN">Librarians</option>
              <option value="ACCOUNTANT">Accountants</option>
              <option value="ADMIN">Administrators</option>
            </select>
          </div>

          {/* Users Grid Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
                  <th className="p-4">Full Name</th>
                  <th className="p-4">Login Username</th>
                  <th className="p-4">Access Level</th>
                  <th className="p-4">Enrollment Details</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredUsers.map((u) => {
                  const sClass = classes.find(c => c.id === u.classId);
                  const sArm = arms.find(a => a.id === u.armId);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/50">
                      <td className="p-4 font-bold text-slate-900">{u.lastName}, {u.firstName} {u.otherName || ''}</td>
                      <td className="p-4 font-mono font-medium text-slate-600">{u.username}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                          u.role === 'ADMIN' ? 'bg-rose-50 text-rose-600 border border-rose-100' :
                          u.role === 'TEACHER' ? 'bg-indigo-50 text-indigo-600 border border-indigo-100' :
                          u.role === 'LIBRARIAN' ? 'bg-teal-50 text-teal-600 border border-teal-100' :
                          u.role === 'ACCOUNTANT' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                          'bg-emerald-50 text-emerald-600 border border-emerald-100'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="p-4 text-slate-500 font-medium">
                        {u.role === 'STUDENT' ? (
                          <span>
                            Class: <b>{sClass ? sClass.name : 'Unallocated'}</b> • Arm: <b>{sArm ? sArm.name : 'Unallocated'}</b>
                            {u.admissionNo && <p className="text-[10px] text-slate-400 font-mono mt-0.5">Adm No: {u.admissionNo}</p>}
                          </span>
                        ) : u.role === 'TEACHER' ? (
                          <span className="text-slate-400">Academic Instructor</span>
                        ) : u.role === 'LIBRARIAN' ? (
                          <span className="text-slate-400">Library Staff</span>
                        ) : u.role === 'ACCOUNTANT' ? (
                          <span className="text-slate-400">Bursary & Accounts Staff</span>
                        ) : (
                          <span className="text-slate-400">Terminal Controller</span>
                        )}
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => handleToggleStatus(u)}
                          className={`flex items-center gap-1 font-bold outline-none ${u.status ? 'text-emerald-600' : 'text-slate-400'}`}
                        >
                          {u.status ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                          <span className="text-[10px] uppercase select-none">{u.status ? 'Active' : 'Suspended'}</span>
                        </button>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => handleOpenUserModal(u)}
                          className="px-2.5 py-1 text-[10px] font-bold text-[#2563EB] hover:bg-blue-50 border border-blue-200 rounded-lg cursor-pointer"
                        >
                          Edit Profile
                        </button>
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: BULK IMPORTS */}
      {activeTab === 'imports' && (
        <div className="p-8 space-y-8 max-w-4xl animate-fade-in">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Bulk Importer & Validator</h2>
            <p className="text-xs text-slate-500 font-medium">Bulk register students, teachers, or examination questions using CSV matrices safely</p>
          </div>

          <div className="bg-white p-6 border border-slate-200 rounded-2xl space-y-6 shadow-sm">
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex flex-wrap gap-2 sm:gap-4">
                <button
                  onClick={() => { setImportType('STUDENT'); setImportReport(null); }}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${importType === 'STUDENT' ? 'bg-blue-50 text-[#2563EB]' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Bulk Import Students
                </button>
                <button
                  onClick={() => { setImportType('TEACHER'); setImportReport(null); }}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${importType === 'TEACHER' ? 'bg-blue-50 text-[#2563EB]' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Bulk Import Teachers
                </button>
                <button
                  onClick={() => { setImportType('SUBJECT'); setImportReport(null); }}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${importType === 'SUBJECT' ? 'bg-blue-50 text-[#2563EB]' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Bulk Import Subjects
                </button>
                <button
                  onClick={() => { setImportType('QUESTION'); setImportReport(null); }}
                  className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${importType === 'QUESTION' ? 'bg-blue-50 text-[#2563EB]' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  Bulk Import Questions
                </button>
              </div>

              <button
                onClick={() => triggerCSVTemplateDownload(importType)}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
              >
                <Download size={12} /> Download Sample template
              </button>
            </div>

            {/* Subject Selector for Questions */}
            {importType === 'QUESTION' && (
              <div className="space-y-3">
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
                  <div>
                    <h4 className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                      <Upload size={14} className="text-blue-600" /> Dedicated Drag & Drop Question Import Studio
                    </h4>
                    <p className="text-[11px] text-blue-800/80 mt-0.5">
                      Interactive CSV parser with drag-and-drop, automated column matching, data validator, and instant preview table.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsQuestionBulkImportModalOpen(true)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 shrink-0"
                  >
                    <Upload size={13} /> Launch Import Studio
                  </button>
                </div>

                <div className="space-y-1.5 p-4 bg-blue-50/50 border border-blue-100 rounded-2xl">
                  <label className="text-xs font-black text-slate-700 block">Target Subject Folder (for Manual CSV parse):</label>
                  <select
                    value={bulkSubjectId}
                    onChange={(e) => setBulkSubjectId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-250 bg-white rounded-xl text-xs font-bold outline-none cursor-pointer"
                  >
                    <option value="">Select subject context...</option>
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                  </select>
                  <p className="text-[10px] text-slate-500 font-medium">As an Administrator, you can bulk import questions into any subject without restriction.</p>
                </div>
              </div>
            )}

            {/* Template Info Help */}
            <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-800 space-y-1">
              <p className="font-bold flex items-center gap-1">
                <HelpCircle size={14} /> Column Header Specifications:
              </p>
              {importType === 'STUDENT' ? (
                <p className="font-mono text-[10px] text-amber-900 leading-relaxed bg-amber-100/50 p-2 rounded border border-amber-200">
                  admissionNo, firstName, lastName, otherName, gender, classId (e.g. class-jss1), armId (e.g. arm-a), parentPhone, password
                </p>
              ) : importType === 'TEACHER' ? (
                <p className="font-mono text-[10px] text-amber-900 leading-relaxed bg-amber-100/50 p-2 rounded border border-amber-200">
                  teacherId, name, email, phone, username, password
                </p>
              ) : importType === 'SUBJECT' ? (
                <div className="space-y-1">
                  <p className="font-mono text-[10px] text-amber-900 leading-relaxed bg-amber-100/50 p-2 rounded border border-amber-200">
                    name, code, classIds, description
                  </p>
                  <p className="text-[10px] text-amber-700">
                    Tip: In <code className="bg-amber-200/60 px-1 py-0.5 rounded font-bold">classIds</code>, list class names or IDs separated by semicolon (e.g. <code className="bg-amber-200/60 px-1 py-0.5 rounded">JSS 1; JSS 2; JSS 3</code>) or use <code className="bg-amber-200/60 px-1 py-0.5 rounded">ALL</code> for every class. Once imported, they are automatically designated as subjects offered waiting for teacher assignment.
                  </p>
                </div>
              ) : (
                <p className="font-mono text-[10px] text-amber-900 leading-relaxed bg-amber-100/50 p-2 rounded border border-amber-200">
                  content, optionA, optionB, optionC, optionD, correctAnswer (e.g. A, B, C, or D), explanation, marks, difficulty (Easy/Medium/Hard), topic, type (MULTIPLE_CHOICE)
                </p>
              )}
              <p className="text-[10px] text-slate-400 mt-1 select-none leading-normal">
                Note: Passwords default to the admissionNo/ID if left blank. Class IDs are found in the structural metadata.
              </p>
            </div>

            {/* Drag & Drop File Upload Area */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Drag & Drop or Select CSV File from Computer:</label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingCsv(true);
                }}
                onDragLeave={() => setIsDraggingCsv(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingCsv(false);
                  const file = e.dataTransfer.files?.[0];
                  if (!file) return;
                  if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
                    addToast('Please drop a valid .csv file', 'warning');
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = (evt) => {
                    const text = evt.target?.result as string;
                    setCsvInputText(text);
                    addToast(`CSV File loaded successfully! (${file.name})`, 'success');
                  };
                  reader.readAsText(file);
                }}
                className={`relative border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
                  isDraggingCsv
                    ? 'border-blue-500 bg-blue-50/60 shadow-inner'
                    : 'border-slate-250 hover:border-blue-400 bg-slate-50/60 hover:bg-white'
                }`}
              >
                <input
                  type="file"
                  id="csv-file-dropzone-input"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = (evt) => {
                      const text = evt.target?.result as string;
                      setCsvInputText(text);
                      addToast(`CSV File loaded successfully! (${file.name})`, 'success');
                    };
                    reader.readAsText(file);
                  }}
                />
                <div className="flex flex-col items-center justify-center gap-2 cursor-pointer" onClick={() => document.getElementById('csv-file-dropzone-input')?.click()}>
                  <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shadow-xs">
                    <Upload size={18} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      Drag and drop your CSV file here, or <span className="text-blue-600 underline">browse files</span>
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Supports UTF-8 CSV matrices with quoted multiline strings</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Input csv text area */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">Verify or Edit Parsed CSV Contents:</label>
              <textarea
                value={csvInputText}
                onChange={(e) => setCsvInputText(e.target.value)}
                placeholder={
                  importType === 'STUDENT' ? "admissionNo,firstName,lastName,otherName,gender,classId,armId,parentPhone,password\nSTUD-002,Oluwaseun,Babajide,Moses,M,class-jss1,arm-a,08031234567" :
                  importType === 'TEACHER' ? "teacherId,name,email,phone,username,password\nTCH-005,Abubakar Bello,abubakar@cbt.org,08091234567,abubakar,secure123" :
                  importType === 'SUBJECT' ? "name,code,classIds,description\nMathematics,MTH101,JSS 1; JSS 2; JSS 3,Core Mathematics Syllabus\nEnglish Language,ENG101,ALL,General English Language Curriculum" :
                  "content,optionA,optionB,optionC,optionD,correctAnswer,explanation,marks,difficulty,topic,type\nWhat is 2+2?,3,4,5,6,B,Simple addition,1.0,Easy,Arith,MULTIPLE_CHOICE"
                }
                className="w-full h-44 p-3 font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-[#2563EB] resize-y"
              />
            </div>

            <button
              onClick={handleCSVImport}
              className="w-full py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm transition-all"
            >
              Parse & Validate Database Import
            </button>
          </div>

          {/* Validation report feedback */}
          {importReport && (
            <div className="bg-white p-6 border border-slate-200 rounded-2xl space-y-4 shadow-sm animate-fade-in">
              <h3 className="font-bold text-slate-900 border-b pb-2">Pre-Import Integrity Matrix</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl text-center">
                  <p className="text-[10px] text-emerald-600 font-bold uppercase select-none">Records Processed</p>
                  <p className="text-2xl font-black text-emerald-800 mt-1">{importReport.success}</p>
                </div>
                <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl text-center">
                  <p className="text-[10px] text-rose-600 font-bold uppercase select-none">Validation Errors</p>
                  <p className="text-2xl font-black text-rose-800 mt-1">{importReport.failed}</p>
                </div>
              </div>

              {importReport.errors.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-red-600">Integrity Warnings List:</p>
                  <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-[11px] font-mono text-red-900 max-h-40 overflow-y-auto space-y-1">
                    {importReport.errors.map((err, i) => (
                      <p key={i}>• {err}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: SETTINGS */}
      {activeTab === 'settings' && (
        <div className="p-8 max-w-2xl space-y-8">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Institutional Configurations</h2>
            <p className="text-xs text-slate-500 font-medium">Configure institution name, academic session states, and test guidelines</p>
          </div>

          <form onSubmit={handleUpdateSettings} className="bg-white p-6 border border-slate-200 rounded-2xl space-y-4 shadow-sm">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 block">Institution Display Name</label>
              <input
                type="text"
                required
                value={schoolSettingsForm.schoolName}
                onChange={(e) => setSchoolSettingsForm((prev: SchoolSetting) => ({ ...prev, schoolName: e.target.value }))}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
              />
            </div>

            {/* Institution Logo Drag & Drop */}
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-bold text-slate-600 block">Institution Logo</label>
              <div 
                onDragOver={(e) => { e.preventDefault(); setIsDraggingLogo(true); }}
                onDragLeave={() => setIsDraggingLogo(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingLogo(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) processLogoFile(file);
                }}
                className={`border-2 border-dashed rounded-2xl p-5 flex flex-col items-center justify-center gap-3 transition-all ${
                  isDraggingLogo ? 'border-blue-500 bg-blue-50/50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100/50'
                }`}
              >
                {schoolSettingsForm.schoolLogo ? (
                  <div className="flex items-center gap-4 w-full">
                    <img 
                      src={schoolSettingsForm.schoolLogo} 
                      alt="Logo Preview" 
                      className="w-16 h-16 object-contain border border-slate-200 rounded-xl bg-white p-1 shadow-sm shrink-0" 
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">Institution Logo Registered</p>
                      <p className="text-[10px] text-slate-400 font-medium">Auto-resized and optimized to lightweight dimensions.</p>
                      <button
                        type="button"
                        onClick={() => setSchoolSettingsForm((prev: SchoolSetting) => ({ ...prev, schoolLogo: '' }))}
                        className="text-[10px] font-bold text-red-600 hover:text-red-700 hover:underline mt-1 cursor-pointer outline-none"
                      >
                        Remove Logo Image
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center space-y-1 w-full">
                    <div className="mx-auto w-10 h-10 bg-slate-200 rounded-xl flex items-center justify-center text-slate-500">
                      <Upload size={18} />
                    </div>
                    <p className="text-xs font-bold text-slate-700">Drag & Drop school logo here</p>
                    <p className="text-[10px] text-slate-400 font-medium">or click the button below to browse</p>
                    <label className="inline-block mt-2 px-3 py-1 bg-white border border-slate-250 rounded-lg text-[10px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer shadow-sm">
                      Select Image File
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) processLogoFile(file);
                        }} 
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Active Academic Session</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2025/2026"
                  value={schoolSettingsForm.currentSession}
                  onChange={(e) => setSchoolSettingsForm((prev: SchoolSetting) => ({ ...prev, currentSession: e.target.value }))}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Current Academic Term</label>
                <select
                  value={schoolSettingsForm.currentTerm}
                  onChange={(e) => setSchoolSettingsForm((prev: SchoolSetting) => ({ ...prev, currentTerm: e.target.value }))}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB] cursor-pointer"
                >
                  <option value="First Term">First Term</option>
                  <option value="Second Term">Second Term</option>
                  <option value="Third Term">Third Term</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 block">Institution Address</label>
              <textarea
                value={schoolSettingsForm.address}
                onChange={(e) => setSchoolSettingsForm((prev: SchoolSetting) => ({ ...prev, address: e.target.value }))}
                className="w-full h-20 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB] resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Global Passing Grade Percentage (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={schoolSettingsForm.passMark}
                  onChange={(e) => setSchoolSettingsForm((prev: SchoolSetting) => ({ ...prev, passMark: Number(e.target.value) }))}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">High School Scientific Calc</label>
                <button
                  type="button"
                  onClick={() => setSchoolSettingsForm((prev: SchoolSetting) => ({ ...prev, allowScientificCalc: !prev.allowScientificCalc }))}
                  className="flex items-center gap-2 mt-2 font-bold outline-none text-slate-700"
                >
                  {schoolSettingsForm.allowScientificCalc ? <ToggleRight size={28} className="text-[#2563EB]" /> : <ToggleLeft size={28} />}
                  <span className="text-xs select-none">Allow advanced candidates scientific keypads</span>
                </button>
              </div>
            </div>

            {/* Exam Activation Security Password (Read-only, Blurred, Database-only) */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Key size={14} className="text-[#2563EB]" />
                    Exam Activation & Approval Security Password
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Required to approve and activate scheduled examination papers. Locked and pulled directly from the database.
                  </p>
                </div>
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md border ${
                  schoolSettingsForm.examActivationPasswordConfigured
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {schoolSettingsForm.examActivationPasswordConfigured ? 'Configured in Database' : 'Not Set in Database'}
                </span>
              </div>

              <div className="relative max-w-md flex items-center justify-between px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl select-none cursor-not-allowed">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Lock size={15} className="text-slate-400 shrink-0" />
                  <span
                    aria-label="Exam activation password is hidden and read-only"
                    className="text-sm font-mono tracking-widest text-slate-700 blur-[3px] select-none pointer-events-none"
                  >
                    {schoolSettingsForm.examActivationPasswordConfigured ? '••••••••••••' : '••••••••'}
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 shrink-0">
                  Read-Only
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                Pulled strictly from Supabase <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-slate-600">cbt_school_settings.exam_activation_password</code>. This field cannot be viewed or edited from Admin Settings.
              </p>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer mt-4"
            >
              Apply Global System Parameters
            </button>
          </form>

          {/* Supabase PostgreSQL Database Card */}
          <div className="bg-white p-6 border border-slate-200 rounded-2xl space-y-6 shadow-sm">
            <div className="flex items-center gap-2 border-b pb-4">
              <Database className="text-[#2563EB]" size={20} />
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide">Supabase PostgreSQL Engine</h3>
                <p className="text-[11px] text-slate-500 font-medium">Production-grade relational database persistence</p>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                The CBT System uses <strong>Supabase PostgreSQL</strong> as its sole primary datastore. 
                Any modification made by anyone in the app—adding questions, creating users, scheduling exams, grading results, or updating settings—is <strong>persisted directly and permanently</strong> to Supabase PostgreSQL.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <p className="text-[10px] text-slate-400 font-bold uppercase select-none">Database Status</p>
                  <div className="flex items-center gap-2">
                    {isSupabaseConnected ? (
                      <>
                        <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
                        <span className="text-xs font-bold text-emerald-700">Supabase PostgreSQL Database Connected</span>
                      </>
                    ) : (
                      <>
                        <span className="w-2.5 h-2.5 bg-amber-500 rounded-full" />
                        <span className="text-xs font-bold text-amber-700">Database Unreachable</span>
                      </>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 font-medium">
                    Credentials loaded from environment variables (<code>SUPABASE_URL</code> and <code>SUPABASE_SERVICE_ROLE_KEY</code>).
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={runSupabaseDiagnostic}
                      disabled={isTestingSupabase}
                      className="px-3 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <RefreshCw size={13} className={isTestingSupabase ? "animate-spin" : ""} />
                      {isTestingSupabase ? "Testing Connection..." : "Test Supabase Connection Live"}
                    </button>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <p className="text-[10px] text-slate-400 font-bold uppercase select-none">Persistence Engine</p>
                  <p className="text-xs font-bold text-slate-800">
                    Direct Backend PostgreSQL Queries
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium">
                    Every create, update, or delete action is saved instantly in PostgreSQL.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleSyncSupabase}
                      disabled={isSyncingSupabase}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <RefreshCw size={13} className={isSyncingSupabase ? "animate-spin" : ""} />
                      {isSyncingSupabase ? "Syncing..." : "Sync All App Data to Supabase"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Direct Supabase Database Connection Form */}
              <div className="p-5 bg-blue-50/50 border border-blue-200 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Database size={14} className="text-blue-600" />
                      <span>Live Supabase Database Connection Setup</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                      Enter your project credentials to connect immediately or sync without restarting.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleConfigureSupabase} className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-600 uppercase">Supabase Project URL</label>
                      <input
                        type="url"
                        placeholder="https://your-project.supabase.co"
                        value={supabaseFormUrl}
                        onChange={(e) => setSupabaseFormUrl(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-blue-600"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-600 uppercase">Supabase Service Role Key (secret)</label>
                      <input
                        type="password"
                        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                        value={supabaseFormKey}
                        onChange={(e) => setSupabaseFormKey(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="submit"
                      disabled={isConfiguringSupabase}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <RefreshCw size={13} className={isConfiguringSupabase ? "animate-spin" : ""} />
                      {isConfiguringSupabase ? "Connecting & Migrating..." : "Connect & Sync Database Now"}
                    </button>
                  </div>
                </form>
              </div>

              {supabaseDiagnostic && (
                <div className={`p-4 rounded-xl border ${
                  supabaseDiagnostic.success 
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900' 
                    : 'bg-amber-50/80 border-amber-200 text-amber-900'
                } space-y-1.5`}>
                  <div className="flex items-center gap-2 font-bold text-xs">
                    {supabaseDiagnostic.success ? (
                      <CheckCircle2 size={16} className="text-emerald-600" />
                    ) : (
                      <AlertTriangle size={16} className="text-amber-600" />
                    )}
                    <span>Supabase Connection Test Result</span>
                  </div>
                  <p className="text-xs font-medium">{supabaseDiagnostic.message}</p>
                  {supabaseDiagnostic.details && (
                    <pre className="text-[11px] font-mono bg-black/5 p-2 rounded-lg overflow-x-auto text-slate-800 mt-2">
                      {JSON.stringify(supabaseDiagnostic.details, null, 2)}
                    </pre>
                  )}
                </div>
              )}

              {/* Supabase SQL Migration Script Section */}
              <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Database size={16} className="text-emerald-400" />
                    <div>
                      <p className="text-xs font-bold text-slate-200">Supabase PostgreSQL Initial Schema Migration Script</p>
                      <p className="text-[10px] text-slate-400">Creates 10 tables + foreign key constraints + default admin/teacher/student accounts</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        if (!sqlScriptText) {
                          try {
                            const res = await fetch('/api/admin/supabase/sql', { headers: { Authorization: `Bearer ${token}` } });
                            const data = await res.json();
                            setSqlScriptText(data.sql || '');
                          } catch {
                            addToast('Failed to fetch SQL migration script', 'error');
                            return;
                          }
                        }
                        setShowSqlPreview(!showSqlPreview);
                      }}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold rounded-lg cursor-pointer transition-all flex items-center gap-1.5 border border-slate-700"
                    >
                      <FileText size={12} /> {showSqlPreview ? 'Hide SQL Code' : 'View SQL Code'}
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          const res = await fetch('/api/admin/supabase/sql?type=upgrade', { headers: { Authorization: `Bearer ${token}` } });
                          const data = await res.json();
                          await navigator.clipboard.writeText(data.sql || '');
                          setSqlScriptText(data.sql || '');
                          setShowSqlPreview(true);
                          addToast('Latest Upgrade SQL Patch copied to clipboard!', 'success');
                        } catch {
                          addToast('Failed to copy upgrade SQL patch', 'error');
                        }
                      }}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold rounded-lg cursor-pointer transition-all flex items-center gap-1.5 shadow-sm"
                      title="Copies only the new tables and columns required for updates"
                    >
                      <Copy size={12} /> Copy Upgrade SQL
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          const res = await fetch('/api/admin/supabase/sql', { headers: { Authorization: `Bearer ${token}` } });
                          const data = await res.json();
                          await navigator.clipboard.writeText(data.sql || '');
                          setSqlScriptText(data.sql || '');
                          addToast('Complete Supabase PostgreSQL creation script copied to clipboard!', 'success');
                        } catch {
                          addToast('Failed to copy SQL script', 'error');
                        }
                      }}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold rounded-lg cursor-pointer transition-all flex items-center gap-1.5 shadow-sm"
                    >
                      <Copy size={12} /> Copy Full Schema
                    </button>
                  </div>
                </div>

                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                  <p className="text-[11px] font-bold text-slate-300">🔑 Default Institutional Sign-In Credentials:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="p-2 bg-slate-900 rounded border border-slate-800">
                      <span className="font-bold text-emerald-400">Admin:</span> <code className="text-slate-200">admin</code> / <code className="text-slate-200">admin123</code>
                    </div>
                    <div className="p-2 bg-slate-900 rounded border border-slate-800">
                      <span className="font-bold text-blue-400">Teacher:</span> <code className="text-slate-200">teacher</code> / <code className="text-slate-200">teacher123</code>
                    </div>
                    <div className="p-2 bg-slate-900 rounded border border-slate-800">
                      <span className="font-bold text-indigo-400">Student:</span> <code className="text-slate-200">student</code> / <code className="text-slate-200">student123</code>
                    </div>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Password Hash Algorithm: Native Node PBKDF2 SHA-512 (1,000 iterations with salt <code className="text-amber-300">cbt_salt_institutional</code>).
                  </p>
                </div>

                {showSqlPreview && (
                  <div className="mt-3">
                    <p className="text-[10px] font-bold text-slate-400 mb-1">Supabase PostgreSQL DDL / Migration Script:</p>
                    <textarea
                      readOnly
                      value={sqlScriptText}
                      rows={12}
                      className="w-full p-3 bg-slate-950 text-emerald-300 font-mono text-[11px] rounded-lg border border-slate-800 focus:outline-none select-all"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: LOGS */}
      {activeTab === 'logs' && (
        <div className="p-8 space-y-8 max-w-6xl">
          <div>
            <h2 className="text-xl font-bold text-slate-900">System Activity Audit Log</h2>
            <p className="text-xs text-slate-500 font-medium">View chronological server transaction events and operator details</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="max-h-[500px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
                    <th className="p-4">Timestamp</th>
                    <th className="p-4">Event Code</th>
                    <th className="p-4">Description</th>
                    <th className="p-4">Operator Account</th>
                    <th className="p-4">Network Client IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-mono">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50">
                      <td className="p-4 text-slate-400">{new Date(log.createdAt).toLocaleString()}</td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-bold rounded text-[10px]">
                          {log.action}
                        </span>
                      </td>
                      <td className="p-4 text-slate-700 font-sans font-semibold">{log.details}</td>
                      <td className="p-4 font-bold text-slate-600">{log.username} ({log.role})</td>
                      <td className="p-4 text-slate-400 font-medium">{log.ipAddress || '127.0.0.1'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: ANNOUNCEMENTS & NOTICES */}
      {activeTab === 'announcements' && (
        <AdminAnnouncementsSection
          token={token}
          userId={user?.id}
          classes={classes}
          subjects={subjects}
          addToast={addToast}
        />
      )}

      {/* Tab Content: EXAM APPROVALS & TOKENS */}
      {activeTab === 'exams' && (
        <div className="p-8 space-y-8 max-w-7xl mx-auto">
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Exam Approvals, Formulation & Access Tokens</h2>
              <p className="text-xs text-slate-500 font-medium">Formulate or edit examinations from the question bank, print all question papers, authorize starts, and export access tokens.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedExamIdsForPrint.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPrintablePaperExam(null);
                    setPrintableMockExam(null);
                    setPrintableMockBatch(null);
                    setPrintablePaperExamIds(selectedExamIdsForPrint);
                  }}
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Printer size={15} />
                  Print Selected ({selectedExamIdsForPrint.length})
                </button>
              )}
              {filteredExams.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPrintablePaperExam(null);
                    setPrintableMockExam(null);
                    setPrintableMockBatch(null);
                    setPrintablePaperExamIds(filteredExams.map(e => e.id));
                  }}
                  className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
                  title="Compile and print all currently filtered examination papers in one A4 packet"
                >
                  <Printer size={15} className="text-blue-600" />
                  Print All Papers ({filteredExams.length})
                </button>
              )}
              <button
                onClick={() => handleOpenAdminExamModal()}
                className="px-4 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus size={16} />
                Formulate New Exam
              </button>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-sm flex flex-wrap gap-3 items-center justify-between">
            <div className="flex flex-wrap gap-3 items-center flex-1 min-w-0">
              <div className="relative w-full max-w-xs">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search exam title or subject..."
                  value={examSearchQuery}
                  onChange={(e) => setExamSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                />
              </div>

              <select
                value={examClassFilter}
                onChange={(e) => setExamClassFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none cursor-pointer focus:bg-white"
              >
                <option value="">All Classes</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>

              <select
                value={examSessionFilter}
                onChange={(e) => setExamSessionFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none cursor-pointer focus:bg-white"
              >
                <option value="">All Sessions</option>
                {Array.from(new Set(exams.map(e => e.session).filter(Boolean))).map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>

              <select
                value={examTermFilter}
                onChange={(e) => setExamTermFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none cursor-pointer focus:bg-white"
              >
                <option value="">All Terms</option>
                <option value="First Term">First Term</option>
                <option value="Second Term">Second Term</option>
                <option value="Third Term">Third Term</option>
              </select>
            </div>

            <button
              onClick={() => {
                setExamSearchQuery('');
                setExamClassFilter('');
                if (schoolSettings) {
                  setExamSessionFilter(schoolSettings.currentSession || '');
                  setExamTermFilter(schoolSettings.currentTerm || '');
                }
              }}
              className="px-3 py-2 text-xs font-bold text-slate-500 hover:text-slate-900 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>

          {/* Core Master-Detail Split Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
            
            {/* Left Panel: Scheduled Exams List */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex justify-between items-center px-1 gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-500 uppercase">Scheduled Examinations ({filteredExams.length})</span>
                {filteredExams.length > 0 && (
                  <div className="flex items-center gap-2 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        const filteredIds = filteredExams.map(e => e.id);
                        const allSelected = filteredIds.every(id => selectedExamIdsForPrint.includes(id));
                        if (allSelected) {
                          setSelectedExamIdsForPrint(prev => prev.filter(id => !filteredIds.includes(id)));
                        } else {
                          setSelectedExamIdsForPrint(Array.from(new Set([...selectedExamIdsForPrint, ...filteredIds])));
                        }
                      }}
                      className="text-blue-600 hover:underline cursor-pointer"
                    >
                      {filteredExams.every(e => selectedExamIdsForPrint.includes(e.id)) ? 'Deselect All' : 'Select All for Print'}
                    </button>
                    {selectedExamIdsForPrint.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedExamIdsForPrint([])}
                        className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-3 overflow-y-auto max-h-[600px] pr-2">
                {filteredExams.length === 0 ? (
                  <div className="p-8 border border-slate-150 rounded-2xl text-center bg-white">
                    <HelpCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-500">No scheduled exams match these parameters.</p>
                  </div>
                ) : (
                  filteredExams.map((exam) => {
                    const isSel = selectedExam?.id === exam.id;
                    const isCheckedForPrint = selectedExamIdsForPrint.includes(exam.id);
                    const subj = subjects.find(s => s.id === exam.subjectId);
                    const cls = classes.find(c => c.id === exam.classId);
                    const totalTokens = exam.tokens?.length || 0;
                    const usedTokens = exam.tokens?.filter((t: any) => t.status === 'used').length || 0;
                    const qCount = exam.examType === 'THEORY_ONLY'
                      ? (exam.theoryConfig?.questions?.length || 0)
                      : (exam.questionIds?.length || 0);

                    return (
                      <div
                        key={exam.id}
                        onClick={() => setSelectedExam(exam)}
                        className={`p-4 border text-left rounded-2xl transition-all cursor-pointer shadow-sm relative overflow-hidden group ${
                          isSel 
                            ? 'bg-[#2563EB]/5 border-[#2563EB] ring-1 ring-[#2563EB]' 
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {/* Status Strip */}
                        <div className={`absolute left-0 top-0 bottom-0 w-1 ${exam.isApproved ? 'bg-emerald-500' : 'bg-amber-400'}`} />

                        <div className="space-y-2 pl-1">
                          <div className="flex justify-between items-center gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={isCheckedForPrint}
                                onClick={(ev) => ev.stopPropagation()}
                                onChange={() => {
                                  setSelectedExamIdsForPrint(prev =>
                                    prev.includes(exam.id)
                                      ? prev.filter(id => id !== exam.id)
                                      : [...prev, exam.id]
                                  );
                                }}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 cursor-pointer shrink-0"
                                title="Select for batch printing"
                              />
                              <span className="text-[11px] font-bold text-[#2563EB] truncate">
                                {cls?.name || 'Unknown Class'} · {subj?.name || 'Subject'}
                              </span>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                              exam.isApproved 
                                ? 'bg-emerald-50 text-emerald-700' 
                                : 'bg-amber-50 text-amber-700'
                            }`}>
                              {exam.isApproved ? 'Activated' : 'Inactive'}
                            </span>
                          </div>

                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-slate-800 line-clamp-1">{exam.title}</h3>
                              <p className="text-[11px] text-slate-500 font-medium mt-0.5 tabular-nums">
                                {exam.examType === 'HYBRID' ? 'Hybrid' : exam.examType === 'THEORY_ONLY' ? 'Theory' : 'Objective'} · {qCount} Qs · {exam.duration} mins
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  handleOpenAdminExamModal(exam);
                                }}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-200 text-slate-600 hover:text-blue-700 cursor-pointer"
                                title="Edit / Formulate Exam Paper"
                              >
                                <Edit3 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  setPrintablePaperExamIds(null);
                                  setPrintableMockExam(null);
                                  setPrintableMockBatch(null);
                                  setPrintablePaperExam(exam);
                                }}
                                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 cursor-pointer"
                                title="Print Question Paper"
                              >
                                <Printer size={13} />
                              </button>
                            </div>
                          </div>

                          <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                            <span>{exam.session || 'Session'} · {exam.term || 'Term'}</span>
                            <span className="font-bold uppercase tracking-wider">
                              {totalTokens > 0 ? `${usedTokens}/${totalTokens} Tokens` : 'No Tokens'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Panel: Detail / Action Center */}
            <div className="lg:col-span-3">
              {!selectedExam ? (
                <div className="p-12 border border-slate-200 bg-white rounded-3xl text-center shadow-sm space-y-3">
                  <HelpCircle className="w-12 h-12 text-slate-300 mx-auto" />
                  <h3 className="text-base font-bold text-slate-700">No Exam Selected</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">Click on any examination from the list on the left to review, edit or formulate questions from the bank, print papers, activate sessions, or manage tokens.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Detailed Card */}
                  <div className="bg-white border border-slate-200 rounded-3xl shadow-sm p-6 space-y-6">
                    <div className="flex justify-between items-start border-b pb-4 gap-3 flex-wrap">
                      <div>
                        <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Scheduled Exam details</span>
                        <h2 className="text-lg font-bold text-slate-900">{selectedExam.title}</h2>
                        <p className="text-xs text-slate-500 font-medium">
                          {classes.find(c => c.id === selectedExam.classId)?.name || 'Class'} · {subjects.find(s => s.id === selectedExam.subjectId)?.name || 'Subject'}
                        </p>
                      </div>

                      {/* Action Controls */}
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span className="text-[9px] font-bold text-slate-400 uppercase">Exam Controls & Activation Gate</span>
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenAdminExamModal(selectedExam)}
                            className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 font-bold text-xs rounded-xl shadow-xs cursor-pointer transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            title="Edit exam details & select/formulate objective questions from question bank"
                          >
                            <Edit3 size={14} className="text-blue-600" />
                            <span>Edit / Formulate</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setPrintablePaperExamIds(null);
                              setPrintableMockExam(null);
                              setPrintableMockBatch(null);
                              setPrintablePaperExam(selectedExam);
                            }}
                            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bold text-xs rounded-xl shadow-xs cursor-pointer transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            title="Preview & Print compact Question Paper or Marking Scheme"
                          >
                            <Printer size={14} className="text-blue-600" />
                            <span>Print Paper</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setLiveMonitorExam(selectedExam)}
                            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <Radio size={14} className="text-emerald-400" />
                            <span>Live Invigilation</span>
                          </button>

                          {selectedExam.isApproved ? (
                            <button
                              onClick={() => handleDisapproveExam(selectedExam)}
                              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition-all flex items-center gap-2 select-none whitespace-nowrap shrink-0"
                            >
                              <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
                              Exam is LIVE (Toggle OFF)
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setExamToApprove(selectedExam);
                                setIsApproveModalOpen(true);
                              }}
                              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition-all flex items-center gap-2 select-none whitespace-nowrap shrink-0"
                            >
                              <span className="w-2.5 h-2.5 rounded-full bg-white/40" />
                              OFFLINE (Toggle ON)
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Specifications Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                      <div className="p-3 bg-slate-50 rounded-xl space-y-0.5">
                        <span className="text-[9px] font-bold text-slate-400 uppercase">Subject & Format</span>
                        <p className="font-extrabold text-slate-700 truncate">
                          {subjects.find(s => s.id === selectedExam.subjectId)?.code || subjects.find(s => s.id === selectedExam.subjectId)?.name || 'N/A'} · {selectedExam.examType === 'HYBRID' ? 'Hybrid' : selectedExam.examType === 'THEORY_ONLY' ? 'Theory' : 'Objective'}
                        </p>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-xl space-y-0.5">
                        <span className="text-[9px] font-bold text-slate-400 uppercase">Linked Questions</span>
                        <p className="font-extrabold text-slate-700 tabular-nums">
                          {selectedExam.examType === 'THEORY_ONLY'
                            ? `${selectedExam.theoryConfig?.questions?.length || 0} Theory (${selectedExam.totalTheoryMarks || 0} mks)`
                            : selectedExam.examType === 'HYBRID'
                              ? `${selectedExam.questionIds?.length || 0} Obj + ${selectedExam.theoryConfig?.questions?.length || 0} Theory`
                              : `${selectedExam.questionIds?.length || 0} Objective (${selectedExam.totalObjectiveMarks || selectedExam.questionIds?.length || 0} mks)`}
                        </p>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-xl space-y-0.5">
                        <span className="text-[9px] font-bold text-slate-400 uppercase">Duration & Pass Mark</span>
                        <p className="font-extrabold text-slate-700 tabular-nums">{selectedExam.duration} Mins · {selectedExam.passMark}%</p>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-xl space-y-0.5">
                        <span className="text-[9px] font-bold text-slate-400 uppercase">Syllabus Term</span>
                        <p className="font-extrabold text-slate-700">{selectedExam.term || 'N/A'}</p>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-xl space-y-0.5">
                        <span className="text-[9px] font-bold text-slate-400 uppercase">Session Year</span>
                        <p className="font-extrabold text-slate-700">{selectedExam.session || 'N/A'}</p>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-xl space-y-0.5">
                        <span className="text-[9px] font-bold text-slate-400 uppercase">Security constraints</span>
                        <p className="font-bold text-slate-700 truncate">
                          {selectedExam.enforceFullScreen ? 'Fullscreen enforced' : 'Standard view'}
                        </p>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-2xl text-xs space-y-1 border border-slate-150">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Instructions & Guidelines</span>
                      <p className="text-slate-600 leading-relaxed font-medium italic">{selectedExam.instructions || 'No specific instructions set.'}</p>
                    </div>
                  </div>

                  {/* Token Manager Card */}
                  <div className="bg-white border border-slate-200 rounded-3xl shadow-sm p-6 space-y-5">
                    <div className="flex justify-between items-start border-b pb-4 flex-wrap gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-slate-800">Entrance Access Tokens</h3>
                          <span className="px-2 py-0.5 bg-blue-50 text-[#2563EB] rounded-full text-[10px] font-extrabold">
                            {selectedExam.tokens?.length || 0} Total
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">
                          Single-use alphanumeric entrance tokens required for students to unlock this approved exam
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 bg-slate-50 p-1 border border-slate-200 rounded-xl">
                          <span className="text-[10px] font-bold text-slate-400 pl-2">Qty:</span>
                          <input
                            type="number"
                            min="1"
                            max="500"
                            value={tokenCount}
                            onChange={(e) => setTokenCount(e.target.value)}
                            placeholder="50"
                            className="w-14 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold outline-none text-slate-700"
                          />
                          <button
                            onClick={() => handleGenerateTokens(selectedExam.id)}
                            className="px-3 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs rounded-lg transition-all cursor-pointer shadow-sm flex items-center gap-1"
                          >
                            <Plus size={13} /> Generate
                          </button>
                        </div>

                        {(selectedExam.tokens?.length || 0) > 0 && (
                          <button
                            onClick={() => setIsTokenPrinting(true)}
                            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 transition-all"
                          >
                            <Download size={13} /> Print / Export
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Stats summary & Token Filters */}
                    {(() => {
                      const allTokens: any[] = selectedExam.tokens || [];
                      const unusedTokens = allTokens.filter(t => t.status !== 'used');
                      const usedTokens = allTokens.filter(t => t.status === 'used');

                      // Filtered by status and search
                      const filteredTokens = allTokens.filter(t => {
                        if (tokenStatusFilter === 'unused' && t.status === 'used') return false;
                        if (tokenStatusFilter === 'used' && t.status !== 'used') return false;
                        if (tokenSearchTerm.trim()) {
                          const query = tokenSearchTerm.trim().toLowerCase();
                          const matchesToken = t.token.toLowerCase().includes(query);
                          const matchesUser = t.usedBy && t.usedBy.toLowerCase().includes(query);
                          return matchesToken || matchesUser;
                        }
                        return true;
                      });

                      const allVisibleSelected = filteredTokens.length > 0 && filteredTokens.every(t => selectedTokens.includes(t.token));
                      const someVisibleSelected = filteredTokens.some(t => selectedTokens.includes(t.token));

                      const toggleSelectAll = () => {
                        if (allVisibleSelected) {
                          const visibleSet = new Set(filteredTokens.map(t => t.token));
                          setSelectedTokens(prev => prev.filter(tok => !visibleSet.has(tok)));
                        } else {
                          const visibleTokens = filteredTokens.map(t => t.token);
                          setSelectedTokens(prev => Array.from(new Set([...prev, ...visibleTokens])));
                        }
                      };

                      const toggleSelectToken = (tokCode: string) => {
                        setSelectedTokens(prev => 
                          prev.includes(tokCode) ? prev.filter(t => t !== tokCode) : [...prev, tokCode]
                        );
                      };

                      if (allTokens.length === 0) {
                        return (
                          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
                            <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                              <Key size={18} />
                            </div>
                            <p className="text-xs text-slate-700 font-bold uppercase tracking-wider">No access tokens generated yet</p>
                            <p className="text-xs text-slate-500 max-w-md mx-auto">
                              Students attempting to start this exam will be prompted that access tokens have not yet been generated. Enter a quantity above and click <b>Generate</b> to provision secure tokens.
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div className="space-y-4">
                          {/* Quick statistics pills */}
                          <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setTokenStatusFilter('all')}
                                className={`px-2.5 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                                  tokenStatusFilter === 'all'
                                    ? 'bg-slate-800 text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                All ({allTokens.length})
                              </button>
                              <button
                                onClick={() => setTokenStatusFilter('unused')}
                                className={`px-2.5 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                                  tokenStatusFilter === 'unused'
                                    ? 'bg-emerald-600 text-white shadow-sm'
                                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                Unused ({unusedTokens.length})
                              </button>
                              <button
                                onClick={() => setTokenStatusFilter('used')}
                                className={`px-2.5 py-1 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                                  tokenStatusFilter === 'used'
                                    ? 'bg-slate-600 text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                Claimed ({usedTokens.length})
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              {/* Bulk actions */}
                              {selectedTokens.length > 0 && (
                                <div className="flex items-center gap-2 animate-fadeIn">
                                  <span className="text-[11px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-md border border-red-200">
                                    {selectedTokens.length} selected
                                  </span>
                                  <button
                                    onClick={() => handleDeleteBulkTokens(selectedExam.id)}
                                    disabled={isDeletingTokens}
                                    className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                  >
                                    <Trash2 size={13} /> Delete Selected ({selectedTokens.length})
                                  </button>
                                  <button
                                    onClick={() => setSelectedTokens([])}
                                    className="px-2.5 py-1.5 text-slate-500 hover:text-slate-800 text-xs font-semibold cursor-pointer"
                                  >
                                    Clear Selection
                                  </button>
                                </div>
                              )}

                              {selectedTokens.length === 0 && (
                                <div className="flex items-center gap-2">
                                  {unusedTokens.length > 0 && (
                                    <button
                                      onClick={() => handleDeleteBulkTokens(selectedExam.id, unusedTokens.map(t => t.token))}
                                      disabled={isDeletingTokens}
                                      className="px-2.5 py-1 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg text-xs font-bold border border-slate-200 hover:border-red-200 transition-all cursor-pointer disabled:opacity-50"
                                      title="Delete all unused tokens in one click"
                                    >
                                      Delete All Unused ({unusedTokens.length})
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleClearAllTokens(selectedExam.id)}
                                    disabled={isDeletingTokens}
                                    className="px-2.5 py-1 text-red-600 hover:bg-red-50 rounded-lg text-xs font-bold border border-red-200 transition-all cursor-pointer disabled:opacity-50"
                                    title="Wipe and clear all tokens for this exam"
                                  >
                                    Clear All
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Search bar */}
                          <div className="relative">
                            <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
                            <input
                              type="text"
                              placeholder="Search token code or claimant student username..."
                              value={tokenSearchTerm}
                              onChange={(e) => setTokenSearchTerm(e.target.value)}
                              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-[#2563EB] transition-all"
                            />
                            {tokenSearchTerm && (
                              <button
                                onClick={() => setTokenSearchTerm('')}
                                className="absolute right-3 top-2 text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                              >
                                ✕
                              </button>
                            )}
                          </div>

                          {/* Table */}
                          {filteredTokens.length === 0 ? (
                            <div className="p-6 text-center bg-slate-50 rounded-2xl border border-dashed text-slate-400 text-xs font-semibold">
                              No tokens matched your filter or search criteria.
                            </div>
                          ) : (
                            <div className="max-h-[360px] overflow-y-auto border border-slate-200 rounded-2xl bg-white shadow-inner">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500 select-none sticky top-0 z-10">
                                    <th className="p-3 w-10 text-center">
                                      <input
                                        type="checkbox"
                                        checked={allVisibleSelected}
                                        ref={el => {
                                          if (el) el.indeterminate = someVisibleSelected && !allVisibleSelected;
                                        }}
                                        onChange={toggleSelectAll}
                                        className="rounded border-slate-300 text-[#2563EB] focus:ring-0 cursor-pointer"
                                        title="Select / Deselect all visible tokens"
                                      />
                                    </th>
                                    <th className="p-3 w-12">#</th>
                                    <th className="p-3">Access Token</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Claimant Account</th>
                                    <th className="p-3">Activated At</th>
                                    <th className="p-3 text-right">Actions</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                                  {filteredTokens.map((tok: any, index: number) => {
                                    const isSelected = selectedTokens.includes(tok.token);
                                    return (
                                      <tr
                                        key={tok.token || index}
                                        className={`transition-colors ${
                                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/70'
                                        }`}
                                      >
                                        <td className="p-3 text-center">
                                          <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => toggleSelectToken(tok.token)}
                                            className="rounded border-slate-300 text-[#2563EB] focus:ring-0 cursor-pointer"
                                          />
                                        </td>
                                        <td className="p-3 text-slate-400 font-sans text-xs">{index + 1}</td>
                                        <td className="p-3 font-extrabold text-slate-800 tracking-wider text-sm flex items-center gap-2">
                                          <span>{tok.token}</span>
                                          <button
                                            onClick={() => {
                                              navigator.clipboard.writeText(tok.token);
                                              addToast(`Token ${tok.token} copied to clipboard!`, 'info');
                                            }}
                                            className="text-slate-300 hover:text-slate-600 transition-colors cursor-pointer"
                                            title="Copy token code"
                                          >
                                            <Copy size={11} />
                                          </button>
                                        </td>
                                        <td className="p-3">
                                          {tok.status === 'used' ? (
                                            <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md text-[9px] font-bold uppercase tracking-wider">
                                              Claimed
                                            </span>
                                          ) : (
                                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/50 rounded-md text-[9px] font-bold uppercase tracking-wider">
                                              Available
                                            </span>
                                          )}
                                        </td>
                                        <td className="p-3 font-semibold font-sans text-slate-600">
                                          {tok.usedBy ? (
                                            <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                                              {tok.usedBy}
                                            </span>
                                          ) : (
                                            <span className="text-slate-400 italic font-sans text-[11px]">Unclaimed</span>
                                          )}
                                        </td>
                                        <td className="p-3 text-slate-400 font-sans text-[11px]">
                                          {tok.usedAt ? new Date(tok.usedAt).toLocaleString() : '-'}
                                        </td>
                                        <td className="p-3 text-right">
                                          <button
                                            onClick={() => handleDeleteSingleToken(selectedExam.id, tok.token)}
                                            disabled={isDeletingTokens}
                                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all cursor-pointer disabled:opacity-50"
                                            title={`Delete access token ${tok.token}`}
                                          >
                                            <Trash2 size={13} />
                                          </button>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: QUESTION BANK & BULK MANAGEMENT */}
      {activeTab === 'questions' && (
        <div className="p-8 space-y-6 max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Institutional Question Bank</h2>
              <p className="text-xs text-slate-500 font-medium">Manage, inspect, filter, and bulk delete question repository items across all subjects and academic sessions.</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => triggerCSVTemplateDownload('QUESTION')}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Download size={13} /> Download Template
              </button>
              <button
                type="button"
                onClick={() => setIsQuestionBulkImportModalOpen(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Upload size={13} /> Bulk Import (CSV)
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {/* Search */}
              <div className="lg:col-span-2 relative">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search questions, options, topics, explanations..."
                  value={adminQSearch}
                  onChange={(e) => setAdminQSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:border-blue-600 transition-colors"
                />
              </div>

              {/* Subject Filter */}
              <div>
                <select
                  value={adminQSubjectFilter}
                  onChange={(e) => setAdminQSubjectFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none cursor-pointer"
                >
                  <option value="ALL">All Subjects</option>
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>

              {/* Session Filter */}
              <div>
                <select
                  value={adminQSessionFilter}
                  onChange={(e) => setAdminQSessionFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none cursor-pointer"
                >
                  <option value="ALL">All Sessions</option>
                  <option value="2025/2026">2025/2026</option>
                  <option value="2024/2025">2024/2025</option>
                  <option value="2026/2027">2026/2027</option>
                </select>
              </div>

              {/* Term Filter */}
              <div>
                <select
                  value={adminQTermFilter}
                  onChange={(e) => setAdminQTermFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none cursor-pointer"
                >
                  <option value="ALL">All Terms</option>
                  <option value="First Term">First Term</option>
                  <option value="Second Term">Second Term</option>
                  <option value="Third Term">Third Term</option>
                </select>
              </div>
            </div>
          </div>

          {/* Filtered Question Data calculations */}
          {(() => {
            const filtered = questions.filter(q => {
              if (adminQSubjectFilter !== 'ALL' && q.subjectId !== adminQSubjectFilter) return false;
              if (adminQClassFilter !== 'ALL' && q.classId !== adminQClassFilter) return false;
              if (adminQSessionFilter !== 'ALL' && q.session && q.session !== adminQSessionFilter) return false;
              if (adminQTermFilter !== 'ALL' && q.term && q.term !== adminQTermFilter) return false;
              if (adminQSearch.trim()) {
                const searchLower = adminQSearch.toLowerCase();
                const contentMatch = q.content?.toLowerCase().includes(searchLower);
                const optMatch = [q.optionA, q.optionB, q.optionC, q.optionD].some(o => o?.toLowerCase().includes(searchLower));
                const topicMatch = q.topic?.toLowerCase().includes(searchLower);
                const explMatch = q.explanation?.toLowerCase().includes(searchLower);
                if (!contentMatch && !optMatch && !topicMatch && !explMatch) return false;
              }
              return true;
            });

            const filteredIds = filtered.map(q => q.id);
            const isAllFilteredSelected = filtered.length > 0 && filteredIds.every(id => selectedAdminQIds.includes(id));
            const isSomeFilteredSelected = filtered.some(q => selectedAdminQIds.includes(q.id));

            return (
              <div className="space-y-4">
                {/* Bulk Action Controls Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-100/80 border border-slate-250 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isAllFilteredSelected}
                        ref={el => { if (el) el.indeterminate = isSomeFilteredSelected && !isAllFilteredSelected; }}
                        onChange={() => {
                          if (isAllFilteredSelected) {
                            setSelectedAdminQIds(prev => prev.filter(id => !filteredIds.includes(id)));
                          } else {
                            setSelectedAdminQIds(prev => Array.from(new Set([...prev, ...filteredIds])));
                          }
                        }}
                        className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                      />
                      <span>Select All Filtered ({filtered.length})</span>
                    </label>

                    {selectedAdminQIds.length > 0 && (
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[11px] font-bold rounded-lg">
                        {selectedAdminQIds.length} Selected
                      </span>
                    )}
                  </div>

                  {selectedAdminQIds.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedAdminQIds([])}
                        className="px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 rounded-lg cursor-pointer"
                      >
                        Clear Selection
                      </button>
                      <button
                        type="button"
                        onClick={handleBulkDeleteAdminQuestions}
                        disabled={isDeletingAdminQs}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Delete Selected ({selectedAdminQIds.length})</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Empty State */}
                {filtered.length === 0 ? (
                  <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
                      <HelpCircle size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">No Questions Found</h4>
                      <p className="text-xs text-slate-400 mt-1">No questions match your current search or filter criteria.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsQuestionBulkImportModalOpen(true)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Upload size={13} /> Bulk Import Questions Now
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filtered.map((q, idx) => {
                      const isSelected = selectedAdminQIds.includes(q.id);
                      const subj = subjects.find(s => s.id === q.subjectId);
                      const cls = classes.find(c => c.id === q.classId);

                      return (
                        <div
                          key={q.id}
                          className={`p-4 bg-white border rounded-2xl transition-all ${
                            isSelected ? 'border-blue-400 ring-2 ring-blue-100 shadow-sm' : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {
                                setSelectedAdminQIds(prev => 
                                  isSelected ? prev.filter(id => id !== q.id) : [...prev, q.id]
                                );
                              }}
                              className="w-4 h-4 mt-1 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer shrink-0"
                            />

                            <div className="flex-1 space-y-2">
                              {/* Metadata Badges */}
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                                <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-bold">
                                  #{idx + 1}
                                </span>
                                {subj && (
                                  <span className="bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded">
                                    {subj.name}
                                  </span>
                                )}
                                {cls && (
                                  <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                                    {cls.name}
                                  </span>
                                )}
                                {q.session && (
                                  <span className="bg-purple-50 text-purple-700 border border-purple-100 px-2 py-0.5 rounded">
                                    {q.session}
                                  </span>
                                )}
                                {q.term && (
                                  <span className="bg-amber-50 text-amber-700 border border-amber-100 px-2 py-0.5 rounded">
                                    {q.term}
                                  </span>
                                )}
                                {q.topic && (
                                  <span className="bg-slate-50 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                                    Topic: {q.topic}
                                  </span>
                                )}
                                <span className="bg-slate-50 text-slate-500 px-1.5 py-0.5 rounded">
                                  Marks: {q.marks || 1} • {q.difficulty || 'Medium'}
                                </span>
                              </div>

                              {/* Question Content */}
                              <div 
                                className="text-xs font-medium text-slate-900 leading-relaxed" 
                                dangerouslySetInnerHTML={{ __html: q.content }} 
                              />

                              {/* Options */}
                              {q.type !== 'THEORY' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                                  {[
                                    { key: 'A', text: q.optionA },
                                    { key: 'B', text: q.optionB },
                                    { key: 'C', text: q.optionC },
                                    { key: 'D', text: q.optionD }
                                  ].filter(opt => opt.text).map(opt => {
                                    const isCorrect = q.correctAnswer?.toUpperCase() === opt.key;
                                    return (
                                      <div
                                        key={opt.key}
                                        className={`p-2 rounded-xl text-xs flex items-center gap-2 border ${
                                          isCorrect 
                                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold' 
                                            : 'bg-slate-50/70 border-slate-150 text-slate-600'
                                        }`}
                                      >
                                        <span className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] shrink-0 font-bold ${
                                          isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                                        }`}>
                                          {opt.key}
                                        </span>
                                        <span className="flex-1 truncate">{opt.text}</span>
                                        {isCorrect && (
                                          <span className="text-[10px] text-emerald-700 uppercase tracking-wider font-bold">
                                            ✓ Correct
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {q.explanation && (
                                <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-150">
                                  <b className="text-slate-700">Explanation:</b> {q.explanation}
                                </p>
                              )}
                            </div>

                            {/* Delete single button */}
                            <button
                              type="button"
                              onClick={() => handleDeleteSingleAdminQuestion(q.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer shrink-0"
                              title="Delete question permanently"
                            >
                              <Trash2 size={15} />
                            </button>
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

      {/* MODAL: Exam Approval Password Prompt */}
      {isApproveModalOpen && examToApprove && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden p-6 relative">
            <h3 className="text-base font-bold text-slate-900 mb-2">Authorize Examination Start</h3>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              To mark the beginning of <b>"{examToApprove.title}"</b> and enable students to take this exam, please enter the Exam Activation Security Password configured in the database.
            </p>

            <form onSubmit={handleApproveExam} className="space-y-4">
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Exam Activation Password</label>
                  <span className="text-[9px] text-[#2563EB] font-bold">Database Verified</span>
                </div>
                <input
                  type="password"
                  required
                  placeholder="Enter activation security password..."
                  value={approvePassword}
                  onChange={(e) => setApprovePassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                />
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setIsApproveModalOpen(false);
                    setApprovePassword('');
                    setExamToApprove(null);
                  }}
                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#2563EB] rounded-xl cursor-pointer shadow-sm"
                >
                  Confirm Activation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Authorize Candidate Retake & Question Management */}
      {isRetakeModalOpen && retakeRecord && retakeExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden p-6 relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <RotateCcw className="text-amber-600" size={18} />
                  Authorize Examination Retake
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Clear prior attempt, reset entrance credentials, and optionally update questions
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsRetakeModalOpen(false);
                  setRetakeRecord(null);
                  setRetakeExam(null);
                  setRetakeStudent(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmRetake} className="space-y-4">
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Candidate:</span>
                  <span className="font-bold text-slate-900">
                    {retakeStudent ? `${retakeStudent.lastName}, ${retakeStudent.firstName}` : retakeRecord.studentName || 'Student #' + retakeRecord.studentId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Admission No:</span>
                  <span className="font-mono font-bold text-slate-800">
                    {retakeStudent?.admissionNo || retakeRecord.admissionNo || 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Examination:</span>
                  <span className="font-bold text-slate-900">{retakeExam.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Previous Recorded Score:</span>
                  <span className="font-bold text-rose-600">
                    {retakeRecord.score} / {retakeRecord.totalPossible} ({Math.round((retakeRecord.score / (retakeRecord.totalPossible || 1)) * 100)}%)
                  </span>
                </div>
              </div>

              {/* Reset token option */}
              <div className="p-3 bg-blue-50/60 border border-blue-100 rounded-2xl flex items-center justify-between">
                <div>
                  <label className="text-xs font-bold text-slate-800 block">Reset Entrance Token</label>
                  <p className="text-[11px] text-slate-500">
                    Marks the candidate's used entrance token as unused so they can log back in.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={retakeResetToken}
                  onChange={(e) => setRetakeResetToken(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded cursor-pointer"
                />
              </div>

              {/* Change questions toggle */}
              <div className="p-3 bg-amber-50/60 border border-amber-200/70 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Shuffle size={14} className="text-amber-600" />
                      Update / Change Examination Questions
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Optionally adjust or re-select question pool items for this retake attempt.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={retakeChangeQuestions}
                    onChange={(e) => setRetakeChangeQuestions(e.target.checked)}
                    className="w-4 h-4 text-amber-600 rounded cursor-pointer"
                  />
                </div>

                {retakeChangeQuestions && (
                  <div className="pt-2 border-t border-amber-200/60 space-y-2">
                    <div className="flex justify-between items-center text-[11px] font-bold text-slate-700">
                      <span>Select Questions ({retakeQuestionIds.length} Selected):</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const availableForSubject = questions
                              .filter(q => q.subjectId === retakeExam.subjectId)
                              .map(q => q.id);
                            setRetakeQuestionIds(availableForSubject);
                          }}
                          className="text-[10px] text-blue-600 hover:underline cursor-pointer"
                        >
                          Select All Subject Questions
                        </button>
                      </div>
                    </div>

                    <div className="max-h-48 overflow-y-auto space-y-1.5 border border-slate-200 rounded-xl p-2 bg-white text-xs">
                      {questions
                        .filter(q => q.subjectId === retakeExam.subjectId)
                        .map(q => {
                          const isSelected = retakeQuestionIds.includes(q.id);
                          return (
                            <label
                              key={q.id}
                              className={`flex items-start gap-2 p-2 rounded-lg cursor-pointer transition-colors ${
                                isSelected ? 'bg-blue-50/70 text-blue-950 font-medium' : 'hover:bg-slate-50 text-slate-600'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setRetakeQuestionIds(prev => [...prev, q.id]);
                                  } else {
                                    setRetakeQuestionIds(prev => prev.filter(id => id !== q.id));
                                  }
                                }}
                                className="mt-0.5 rounded text-blue-600"
                              />
                              <span className="text-[11px] leading-tight line-clamp-2">
                                {q.text || 'Question #' + q.id}
                              </span>
                            </label>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  disabled={isSubmittingRetake}
                  onClick={() => {
                    setIsRetakeModalOpen(false);
                    setRetakeRecord(null);
                    setRetakeExam(null);
                    setRetakeStudent(null);
                  }}
                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRetake || (retakeChangeQuestions && retakeQuestionIds.length === 0)}
                  className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-xl cursor-pointer shadow-sm transition-all flex items-center gap-1.5"
                >
                  {isSubmittingRetake ? (
                    <span>Authorizing...</span>
                  ) : (
                    <>
                      <RotateCcw size={13} />
                      <span>Confirm & Authorize Retake</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINT SLIPS OVERLAY */}
      {isTokenPrinting && selectedExam && createPortal(
        <div className="fixed inset-0 z-50 bg-white overflow-y-auto p-8 print-container">
          <style>{`
              @media print {
                @page {
                  size: A4 portrait;
                  margin: 5mm;
                }
                body {
                  background: white !important;
                  color: black !important;
                  margin: 0 !important;
                  padding: 0 !important;
                }
                #root {
                  display: none !important;
                }
                .print-container {
                  display: block !important;
                  position: absolute !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100% !important;
                  height: auto !important;
                  z-index: 999999 !important;
                  padding: 0 !important;
                  margin: 0 !important;
                  background: white !important;
                }
                .print-token-card {
                  height: 25.5mm !important;
                  page-break-inside: avoid !important;
                  break-inside: avoid !important;
                  box-sizing: border-box !important;
                }
                .print-page-sheet {
                  page-break-after: always !important;
                  break-after: page !important;
                  height: 280mm !important;
                  box-sizing: border-box !important;
                }
              }
          `}</style>
          
          <div className="flex justify-between items-center pb-6 mb-8 border-b print:hidden">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Printable Exam Entrance Slips</h2>
              <p className="text-xs text-slate-500 font-medium">Export slips for "{selectedExam.title}" as PDF or send to standard printer (A4 portrait format, 40 slips per page max)</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 text-xs font-bold text-white bg-[#2563EB] rounded-xl cursor-pointer"
              >
                Trigger Print / Save as PDF
              </button>
              <button
                onClick={() => setIsTokenPrinting(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl cursor-pointer"
              >
                Close Print View
              </button>
            </div>
          </div>

          <div className="space-y-12 print:space-y-0">
            {(() => {
              const rawTokens = selectedExam.tokens || [];
              const tokenChunks: any[][] = [];
              for (let i = 0; i < rawTokens.length; i += 40) {
                tokenChunks.push(rawTokens.slice(i, i + 40));
              }

              if (tokenChunks.length === 0) {
                return (
                  <p className="text-slate-500 text-xs italic text-center">No tokens found for this exam.</p>
                );
              }

              return tokenChunks.map((chunk, chunkIndex) => (
                <div 
                  key={chunkIndex} 
                  className="print-page-sheet break-after-page page-break-inside-avoid pb-8 print:pb-0 print:pt-0 print:mb-0"
                >
                  {/* Visual indicator in screen mode for multiple pages */}
                  {tokenChunks.length > 1 && (
                    <div className="text-xs font-bold text-slate-400 mb-2 border-b pb-1 print:hidden flex justify-between select-none">
                      <span>PAGE {chunkIndex + 1} OF {tokenChunks.length}</span>
                      <span>Tokens {chunkIndex * 40 + 1} - {Math.min((chunkIndex + 1) * 40, rawTokens.length)}</span>
                    </div>
                  )}
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-3 print:gap-1.5">
                    {chunk.map((tokenObj: any, index: number) => {
                      const globalIndex = chunkIndex * 40 + index + 1;
                      const subj = subjects.find(s => s.id === selectedExam.subjectId);
                      const cls = classes.find(c => c.id === selectedExam.classId);

                      return (
                        <div 
                          key={index} 
                          className="print-token-card p-3 print:p-2 border border-slate-300 print:border-slate-400 border-dashed rounded-lg bg-white relative flex flex-col justify-between text-left shadow-sm print:shadow-none"
                        >
                          {/* Token Number Header */}
                          <div className="flex justify-between items-center text-[10px] print:text-[8px] font-mono text-slate-400">
                            <span className="font-bold uppercase tracking-wider">Pass #{globalIndex}</span>
                            <span className="font-semibold uppercase text-emerald-600 text-[8px] print:text-[7px]">Unused</span>
                          </div>

                          {/* Large Token Key */}
                          <div className="my-2 py-1 print:my-1 print:py-0.5 bg-slate-50 border border-slate-100 rounded text-center select-all">
                            <span className="text-base print:text-sm font-extrabold font-mono tracking-widest text-slate-900 block">
                              {tokenObj.token}
                            </span>
                          </div>

                          {/* Small Details Block */}
                          <div className="space-y-0.5 border-t border-slate-100 pt-1">
                            <p className="text-[10px] print:text-[8px] font-bold text-slate-700 truncate">
                              {subj?.name || 'Subject N/A'}
                            </p>
                            <p className="text-[9px] print:text-[7px] font-medium text-slate-500 truncate">
                              Class: <b className="text-slate-700">{cls?.name || 'N/A'}</b>
                            </p>
                            <div className="flex justify-between items-center text-[8px] print:text-[6px] text-slate-400 font-medium">
                              <span className="truncate">{selectedExam.term || 'Term N/A'}</span>
                              <span className="truncate">{selectedExam.session || 'Session N/A'}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ));
            })()}
          </div>
        </div>,
        document.body
      )}

      {/* MODAL: Register/Edit User Profile */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden p-6 relative">
            <h3 className="text-base font-bold text-slate-900 mb-4 border-b pb-2">
              {userForm.id ? 'Edit User Profile' : 'Register New Account'}
            </h3>

            <form onSubmit={handleSaveUser} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">First Name</label>
                  <input
                    type="text"
                    required
                    value={userForm.firstName}
                    onChange={(e) => setUserForm(prev => ({ ...prev, firstName: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Surname</label>
                  <input
                    type="text"
                    required
                    value={userForm.lastName}
                    onChange={(e) => setUserForm(prev => ({ ...prev, lastName: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Login Username / ID</label>
                  <input
                    type="text"
                    required
                    value={userForm.username}
                    onChange={(e) => setUserForm(prev => ({ ...prev, username: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">
                    {userForm.id ? 'Security Password (Leave blank to keep same)' : 'Security Password'}
                  </label>
                  <input
                    type="password"
                    required={!userForm.id}
                    value={userForm.password}
                    onChange={(e) => setUserForm(prev => ({ ...prev, password: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Profile Role</label>
                  <select
                    value={userForm.role}
                    onChange={(e) => setUserForm(prev => ({ ...prev, role: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB] cursor-pointer"
                  >
                    <option value="STUDENT">Student</option>
                    <option value="TEACHER">Teacher</option>
                    <option value="LIBRARIAN">Librarian</option>
                    <option value="ACCOUNTANT">Accountant</option>
                    <option value="ADMIN">Administrator</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Contact Email</label>
                  <input
                    type="email"
                    value={userForm.email}
                    onChange={(e) => setUserForm(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                  />
                </div>
              </div>

              {userForm.role === 'STUDENT' && (
                <div className="p-3 bg-slate-50 border border-slate-150 rounded-xl space-y-3">
                  <p className="text-[10px] font-bold text-slate-500 uppercase select-none">Enrollment Class allocations</p>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase">Class allocation</label>
                      <select
                        value={userForm.classId}
                        onChange={(e) => setUserForm(prev => ({ ...prev, classId: e.target.value }))}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-[11px] outline-none"
                      >
                        <option value="">None</option>
                        {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase">Arm Allocation</label>
                      <select
                        value={userForm.armId}
                        onChange={(e) => setUserForm(prev => ({ ...prev, armId: e.target.value }))}
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-[11px] outline-none"
                      >
                        <option value="">None</option>
                        {arms.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase">Admission No</label>
                      <input
                        type="text"
                        value={userForm.admissionNo}
                        onChange={(e) => setUserForm(prev => ({ ...prev, admissionNo: e.target.value }))}
                        placeholder="e.g. ADM-900"
                        className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-[11px] outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Parent Mobile Phone</label>
                    <input
                      type="text"
                      placeholder="e.g. 080XXXXXXXX"
                      value={userForm.parentPhone}
                      onChange={(e) => setUserForm(prev => ({ ...prev, parentPhone: e.target.value }))}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none"
                    />
                  </div>
                </div>
              )}

              {/* TEACHER PROFILE ASSIGNMENTS (School -> Class -> Subject -> Teacher) */}
              {userForm.role === 'TEACHER' && userForm.id && (
                <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between border-b border-indigo-200/80 pb-2">
                    <div>
                      <p className="text-[11px] font-bold text-indigo-950 uppercase tracking-wider">
                        Academic Instructor Assignments
                      </p>
                      <p className="text-[10px] text-indigo-700 font-medium">
                        School ➔ Class ➔ Subject ➔ Teacher
                      </p>
                    </div>
                    <span className="text-[10px] font-bold bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full border border-indigo-200">
                      {assignments.filter(a => a.teacherId === userForm.id).length} Assigned
                    </span>
                  </div>

                  {/* Existing Assignments for this teacher */}
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {assignments.filter(a => a.teacherId === userForm.id).length === 0 ? (
                      <p className="text-[11px] text-indigo-500 italic py-1">No class subjects currently assigned to this teacher.</p>
                    ) : (
                      assignments.filter(a => a.teacherId === userForm.id).map(a => (
                        <div key={a.id} className="flex items-center justify-between p-2 bg-white rounded-lg border border-indigo-100 text-xs">
                          <div>
                            <span className="font-bold text-slate-800">{a.className}</span>
                            <span className="text-slate-400 mx-1.5">➔</span>
                            <span className="font-semibold text-indigo-700">{a.subjectName}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteAssignment(a.id)}
                            className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer transition-colors"
                            title="Revoke Assignment"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Add New Assignment in Teacher Profile Form */}
                  <div className="pt-2 border-t border-indigo-200/70 space-y-2">
                    <p className="text-[10px] font-bold text-indigo-950 uppercase">Assign Class & Subject Directly in Profile</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[9px] font-bold text-indigo-800 uppercase block mb-1">Target Class</label>
                        <select
                          value={teacherProfileClassId}
                          onChange={(e) => {
                            setTeacherProfileClassId(e.target.value);
                            setTeacherProfileSubjectId('');
                          }}
                          className="w-full p-2 bg-white border border-indigo-200 rounded-lg text-xs font-semibold outline-none focus:border-indigo-600"
                        >
                          <option value="">-- Choose Class --</option>
                          {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </div>

                      <div>
                        <label className="text-[9px] font-bold text-indigo-800 uppercase block mb-1">Target Stream / Arm</label>
                        <select
                          value={teacherProfileArmId}
                          onChange={(e) => {
                            setTeacherProfileArmId(e.target.value);
                            setTeacherProfileSubjectId('');
                          }}
                          className="w-full p-2 bg-purple-50 border border-purple-200 text-purple-900 rounded-lg text-xs font-semibold outline-none focus:border-indigo-600"
                        >
                          <option value="ALL">All Streams (General Assignment)</option>
                          {arms.map(a => <option key={a.id} value={a.id}>Stream {a.name} Only</option>)}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="text-[9px] font-bold text-indigo-800 uppercase block mb-1">Class-Allocated Subject</label>
                        <select
                          value={teacherProfileSubjectId}
                          onChange={(e) => setTeacherProfileSubjectId(e.target.value)}
                          disabled={!teacherProfileClassId}
                          className="w-full p-2 bg-white border border-indigo-200 rounded-lg text-xs font-semibold outline-none focus:border-indigo-600 disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          <option value="">-- Choose Subject --</option>
                          {subjects
                            .filter(s => {
                              if (!teacherProfileClassId) return false;
                              const allocated = classSubjects.filter(cs => cs.classId === teacherProfileClassId);
                              if (classSubjects.length === 0 || allocated.length === 0) return true;
                              return allocated.some(cs => 
                                cs.subjectId === s.id && 
                                (teacherProfileArmId === 'ALL' ? (cs.isGeneral || !cs.armId) : (cs.isGeneral || !cs.armId || cs.armId === teacherProfileArmId))
                              );
                            })
                            .map(s => (
                              <option key={s.id} value={s.id}>
                                {s.name} {s.code ? `(${s.code})` : ''}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAssignToTeacherInProfile(userForm.id)}
                      disabled={isAssigningInProfile || !teacherProfileClassId || !teacherProfileSubjectId}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <CheckCircle2 size={13} />
                      {isAssigningInProfile ? 'Assigning...' : 'Assign to Teacher Profile'}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#2563EB] rounded-xl cursor-pointer"
                >
                  Save Account Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Admin Configure / Edit / Formulate Exam Paper */}
      {isConfigureExamModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm no-print">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-4xl w-full overflow-hidden p-6 relative flex flex-col max-h-[92vh]">
            <div className="flex justify-between items-center border-b pb-3 mb-4 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {adminExamForm.id ? 'Edit & Formulate Examination Paper' : 'Formulate New Examination Paper'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Configure examination details and select or auto-pick objective questions directly from the institutional question bank.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsConfigureExamModalOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveAdminExam} className="space-y-4 overflow-y-auto flex-1 pr-1 pb-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Examination Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. JSS 1 First Term Mathematics Examination"
                    value={adminExamForm.title}
                    onChange={(e) => setAdminExamForm(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Passing Grade (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={adminExamForm.passMark}
                    onChange={(e) => setAdminExamForm(prev => ({ ...prev, passMark: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Subject</label>
                  <select
                    value={adminExamForm.subjectId}
                    onChange={(e) => setAdminExamForm(prev => ({ ...prev, subjectId: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none cursor-pointer"
                  >
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name} {s.code ? `(${s.code})` : ''}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Target Class</label>
                  <select
                    value={adminExamForm.classId}
                    onChange={(e) => setAdminExamForm(prev => ({ ...prev, classId: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none cursor-pointer"
                  >
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Stream / Arm</label>
                  <select
                    value={adminExamForm.armId || 'ALL'}
                    onChange={(e) => setAdminExamForm(prev => ({ ...prev, armId: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none cursor-pointer"
                  >
                    <option value="ALL">All Streams (General)</option>
                    {arms.map(a => <option key={a.id} value={a.id}>{a.name} Only</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Session</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2025/2026"
                    value={adminExamForm.session || ''}
                    onChange={(e) => setAdminExamForm(prev => ({ ...prev, session: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none font-medium"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Term</label>
                  <select
                    value={adminExamForm.term || '1st Term'}
                    onChange={(e) => setAdminExamForm(prev => ({ ...prev, term: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none cursor-pointer font-medium"
                  >
                    <option value="1st Term">1st Term</option>
                    <option value="2nd Term">2nd Term</option>
                    <option value="3rd Term">3rd Term</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Duration (Minutes)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={adminExamForm.duration}
                    onChange={(e) => setAdminExamForm(prev => ({ ...prev, duration: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none tabular-nums"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Approval & Activation Gate</label>
                  <button
                    type="button"
                    onClick={() => setAdminExamForm(prev => ({ ...prev, isApproved: !prev.isApproved }))}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-between cursor-pointer ${
                      adminExamForm.isApproved 
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800' 
                        : 'bg-amber-50 border-amber-300 text-amber-800'
                    }`}
                  >
                    <span>{adminExamForm.isApproved ? 'Approved & Activated (Live for Students)' : 'Pending / Offline'}</span>
                    <span className="text-[10px] uppercase underline">{adminExamForm.isApproved ? 'Deactivate' : 'Approve Now'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Exam Instructions & Candidate Guidelines</label>
                <input
                  type="text"
                  value={adminExamForm.instructions || ''}
                  onChange={(e) => setAdminExamForm(prev => ({ ...prev, instructions: e.target.value }))}
                  placeholder="Enter candidate instructions printed on the question paper..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Calculator Restriction</label>
                  <select
                    value={adminExamForm.allowCalculator}
                    onChange={(e) => setAdminExamForm(prev => ({ ...prev, allowCalculator: e.target.value as any }))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs cursor-pointer"
                  >
                    <option value="none">No calculator allowed</option>
                    <option value="normal">Standard calculator</option>
                    <option value="scientific">Scientific calculator</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Security & Delivery Options</label>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setAdminExamForm(prev => ({ ...prev, enforceFullScreen: !prev.enforceFullScreen }))}
                      className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer text-slate-700"
                    >
                      {adminExamForm.enforceFullScreen ? <CheckCircle2 className="text-blue-600" size={15} /> : <AlertTriangle className="text-slate-400" size={15} />}
                      Fullscreen Lock
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminExamForm(prev => ({ ...prev, shuffleQuestions: !prev.shuffleQuestions }))}
                      className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer text-slate-700"
                    >
                      {adminExamForm.shuffleQuestions ? <CheckCircle2 className="text-blue-600" size={15} /> : <AlertTriangle className="text-slate-400" size={15} />}
                      Shuffle Qs
                    </button>
                  </div>
                </div>
              </div>

              {/* Exam Structure & Optional Theory Config */}
              <div className="border border-slate-200 rounded-2xl bg-slate-50/40 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 uppercase block">Examination Paper Format</label>
                    <span className="text-[11px] text-slate-500">Choose Objective Only (from Question Bank), Hybrid (Obj + Theory), or Theory Only</span>
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 text-xs font-semibold">
                    {(['OBJECTIVE_ONLY', 'HYBRID', 'THEORY_ONLY'] as ExamType[]).map(t => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setAdminExamForm(prev => ({
                          ...prev,
                          examType: t,
                          totalObjectiveMarks: t === 'THEORY_ONLY' ? 0 : prev.totalObjectiveMarks,
                          totalTheoryMarks: t === 'OBJECTIVE_ONLY' ? 0 : (prev.totalTheoryMarks || prev.theoryConfig?.totalTheoryMarks || 0)
                        }))}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                          adminExamForm.examType === t ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t === 'OBJECTIVE_ONLY' ? 'Objective Only' : t === 'HYBRID' ? 'Hybrid (Obj + Theory)' : 'Theory Only'}
                      </button>
                    ))}
                  </div>
                </div>

                {adminExamForm.examType !== 'OBJECTIVE_ONLY' && (
                  <TheoryExamBuilder
                    examType={adminExamForm.examType}
                    onExamTypeChange={(type) => setAdminExamForm(prev => ({ ...prev, examType: type }))}
                    totalObjectiveMarks={adminExamForm.totalObjectiveMarks}
                    onTotalObjectiveMarksChange={(marks) => setAdminExamForm(prev => ({ ...prev, totalObjectiveMarks: marks }))}
                    totalTheoryMarks={adminExamForm.totalTheoryMarks}
                    onTotalTheoryMarksChange={(marks) => setAdminExamForm(prev => ({
                      ...prev,
                      totalTheoryMarks: marks,
                      theoryConfig: { ...(prev.theoryConfig || { totalTheoryMarks: 0, requiredQuestionsCount: 1, totalQuestionsToAnswer: 1, questions: [] }), totalTheoryMarks: marks }
                    }))}
                    theoryConfig={adminExamForm.theoryConfig || { totalTheoryMarks: 0, requiredQuestionsCount: 1, totalQuestionsToAnswer: 1, questions: [] }}
                    onTheoryConfigChange={(config) => setAdminExamForm(prev => ({
                      ...prev,
                      theoryConfig: config,
                      totalTheoryMarks: config.totalTheoryMarks
                    }))}
                    objectiveQuestionCount={adminExamForm.questionIds.length}
                  />
                )}
              </div>

              {/* Objective Question Bank Formulation Picker */}
              {adminExamForm.examType !== 'THEORY_ONLY' && (() => {
                const subjectPool = adminExamQIncludeAllSubjects
                  ? questions
                  : questions.filter(q => !adminExamForm.subjectId || q.subjectId === adminExamForm.subjectId);

                const availableSessions = Array.from(new Set([
                  schoolSettings?.currentSession || '2025/2026',
                  ...subjectPool.map(q => q.session).filter(Boolean)
                ])) as string[];

                const availableTopics = Array.from(new Set(subjectPool.map(q => q.topic).filter(Boolean))) as string[];

                const filteredExamQs = subjectPool.filter(q => {
                  if (adminExamQClassFilter !== 'ALL' && q.classId && q.classId !== adminExamQClassFilter) return false;
                  if (adminExamQSessionFilter !== 'ALL' && q.session && q.session !== adminExamQSessionFilter) return false;
                  if (adminExamQTermFilter !== 'ALL' && q.term && normalizeTermKey(q.term) !== normalizeTermKey(adminExamQTermFilter)) return false;
                  if (adminExamQTopicFilter !== 'ALL' && (q.topic || '') !== adminExamQTopicFilter) return false;
                  if (adminExamQTypeFilter !== 'ALL' && (q.type || 'MULTIPLE_CHOICE') !== adminExamQTypeFilter) return false;
                  if (adminExamQSearch.trim()) {
                    const s = adminExamQSearch.trim().toLowerCase();
                    const hay = `${q.content || ''} ${q.topic || ''} ${q.optionA || ''} ${q.optionB || ''} ${q.optionC || ''} ${q.optionD || ''}`.toLowerCase();
                    if (!hay.includes(s)) return false;
                  }
                  return true;
                });

                const filteredIds = filteredExamQs.map(q => q.id);
                const allFilteredSelected = filteredIds.length > 0 && filteredIds.every(id => adminExamForm.questionIds.includes(id));
                const selectedQuestionsList = questions.filter(q => adminExamForm.questionIds.includes(q.id));
                const selectedMarksTotal = selectedQuestionsList.reduce((sum, q) => sum + (Number(q.marks) || 1), 0);

                const handleAutoPickQuestions = () => {
                  const count = Math.max(1, parseInt(adminExamAutoPickCount || '1', 10) || 1);
                  const unselectedPool = filteredExamQs.filter(q => !adminExamForm.questionIds.includes(q.id));
                  if (unselectedPool.length === 0) {
                    addToast('All filtered questions are already selected or none match the filters.', 'info');
                    return;
                  }
                  // Fisher-Yates shuffle on filtered pool
                  const poolCopy = [...unselectedPool];
                  for (let i = poolCopy.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [poolCopy[i], poolCopy[j]] = [poolCopy[j], poolCopy[i]];
                  }
                  const picked = poolCopy.slice(0, count);
                  const nextIds = Array.from(new Set([...adminExamForm.questionIds, ...picked.map(q => q.id)]));
                  const nextMarks = questions
                    .filter(q => nextIds.includes(q.id))
                    .reduce((sum, q) => sum + (Number(q.marks) || 1), 0);

                  setAdminExamForm(prev => ({
                    ...prev,
                    questionIds: nextIds,
                    totalObjectiveMarks: nextMarks
                  }));
                  addToast(`Added ${picked.length} objective questions from the question bank.`, 'success');
                };

                return (
                  <div className="space-y-3 p-4 border border-slate-200 rounded-2xl bg-slate-50/60">
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <div>
                        <label className="text-xs font-bold text-slate-900 block">
                          Formulate Objective Section from Question Bank
                        </label>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          <b className="text-blue-700">{adminExamForm.questionIds.length}</b> selected · <b className="text-slate-800">{selectedMarksTotal}</b> marks · <span className="text-slate-500">{filteredExamQs.length} matching in bank</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Quick Auto-Pick N random questions */}
                        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1">
                          <input
                            type="number"
                            min="1"
                            max={Math.max(1, filteredExamQs.length)}
                            value={adminExamAutoPickCount}
                            onChange={(e) => setAdminExamAutoPickCount(e.target.value)}
                            className="w-12 px-1.5 py-0.5 text-xs font-bold text-slate-800 outline-none tabular-nums text-center"
                            title="Number of random questions to pick"
                          />
                          <button
                            type="button"
                            onClick={handleAutoPickQuestions}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            title="Randomly select this many questions from the filtered bank"
                          >
                            <Wand2 size={11} /> Auto-Pick
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const nextIds = allFilteredSelected
                              ? adminExamForm.questionIds.filter(id => !filteredIds.includes(id))
                              : Array.from(new Set([...adminExamForm.questionIds, ...filteredIds]));
                            const nextMarks = questions
                              .filter(q => nextIds.includes(q.id))
                              .reduce((sum, q) => sum + (Number(q.marks) || 1), 0);
                            setAdminExamForm(prev => ({
                              ...prev,
                              questionIds: nextIds,
                              totalObjectiveMarks: nextMarks
                            }));
                          }}
                          className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-blue-50 text-blue-700 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          {allFilteredSelected ? 'Deselect Filtered' : `Select Filtered (${filteredIds.length})`}
                        </button>

                        {adminExamForm.questionIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setAdminExamForm(prev => ({ ...prev, questionIds: [], totalObjectiveMarks: 0 }))}
                            className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-rose-50 text-rose-600 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            Clear All
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Search & Filters */}
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-white p-2.5 rounded-xl border border-slate-200">
                      <div className="col-span-2 relative">
                        <Search size={13} className="absolute left-2.5 top-2 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search question text, option, or topic..."
                          value={adminExamQSearch}
                          onChange={(e) => setAdminExamQSearch(e.target.value)}
                          className="w-full pl-8 pr-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:bg-white focus:border-blue-500"
                        />
                      </div>

                      <select
                        value={adminExamQClassFilter}
                        onChange={(e) => setAdminExamQClassFilter(e.target.value)}
                        className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none cursor-pointer"
                      >
                        <option value="ALL">All Classes</option>
                        {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>

                      <select
                        value={adminExamQSessionFilter}
                        onChange={(e) => setAdminExamQSessionFilter(e.target.value)}
                        className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none cursor-pointer"
                      >
                        <option value="ALL">All Sessions</option>
                        {availableSessions.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>

                      <select
                        value={adminExamQTermFilter}
                        onChange={(e) => setAdminExamQTermFilter(e.target.value)}
                        className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none cursor-pointer"
                      >
                        <option value="ALL">All Terms</option>
                        <option value="First Term">1st Term</option>
                        <option value="Second Term">2nd Term</option>
                        <option value="Third Term">3rd Term</option>
                      </select>

                      <select
                        value={adminExamQTypeFilter}
                        onChange={(e) => setAdminExamQTypeFilter(e.target.value)}
                        className="px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none cursor-pointer"
                      >
                        <option value="ALL">All Types</option>
                        <option value="MULTIPLE_CHOICE">Multiple Choice</option>
                        <option value="TRUE_FALSE">True / False</option>
                        <option value="FILL_IN_THE_BLANK">Fill in Blank</option>
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 text-slate-600 font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={adminExamQIncludeAllSubjects}
                            onChange={(e) => setAdminExamQIncludeAllSubjects(e.target.checked)}
                            className="rounded border-slate-300 text-blue-600 cursor-pointer"
                          />
                          <span>Include questions from all subjects</span>
                        </label>
                        {availableTopics.length > 0 && (
                          <select
                            value={adminExamQTopicFilter}
                            onChange={(e) => setAdminExamQTopicFilter(e.target.value)}
                            className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[11px] outline-none cursor-pointer"
                          >
                            <option value="ALL">All Topics ({availableTopics.length})</option>
                            {availableTopics.map(t => <option key={t} value={t}>{t}</option>)}
                          </select>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-slate-500 font-medium">Obj Total Marks:</span>
                        <input
                          type="number"
                          min="0"
                          value={adminExamForm.totalObjectiveMarks}
                          onChange={(e) => setAdminExamForm(prev => ({ ...prev, totalObjectiveMarks: Number(e.target.value) }))}
                          className="w-16 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none tabular-nums text-center"
                        />
                      </div>
                    </div>

                    <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1 text-xs">
                      {filteredExamQs.length === 0 ? (
                        <div className="p-6 text-center bg-white border border-slate-200 rounded-xl text-slate-400 text-xs font-medium">
                          No questions match the current filters. Try switching "Include questions from all subjects" or resetting Session/Term filters.
                        </div>
                      ) : (
                        filteredExamQs.map((q) => {
                          const isSelected = adminExamForm.questionIds.includes(q.id);
                          const subjName = subjects.find(s => s.id === q.subjectId)?.name;
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => {
                                setAdminExamForm(prev => {
                                  const exists = prev.questionIds.includes(q.id);
                                  const nextIds = exists
                                    ? prev.questionIds.filter(id => id !== q.id)
                                    : [...prev.questionIds, q.id];
                                  const nextMarks = questions
                                    .filter(item => nextIds.includes(item.id))
                                    .reduce((sum, item) => sum + (Number(item.marks) || 1), 0);
                                  return {
                                    ...prev,
                                    questionIds: nextIds,
                                    totalObjectiveMarks: nextMarks
                                  };
                                });
                              }}
                              className={`w-full text-left p-2.5 border rounded-xl flex gap-3 items-start cursor-pointer transition-colors ${
                                isSelected ? 'bg-blue-50 border-blue-200 text-slate-900' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <span className={`w-4 h-4 rounded mt-0.5 border flex items-center justify-center font-bold text-[10px] shrink-0 ${
                                isSelected ? 'bg-[#2563EB] border-[#2563EB] text-white' : 'bg-slate-50 border-slate-300 text-transparent'
                              }`}>
                                ✓
                              </span>
                              <div className="flex-1 min-w-0">
                                <RichTextDisplay content={q.content} className="font-semibold line-clamp-2" />
                                <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-slate-500 tabular-nums">
                                  <span>{q.type === 'TRUE_FALSE' ? 'True/False' : q.type === 'FILL_IN_THE_BLANK' ? 'Fill-in-Blank' : 'MCQ'}</span>
                                  {adminExamQIncludeAllSubjects && subjName && (
                                    <>
                                      <span>·</span>
                                      <span className="font-semibold text-blue-700">{subjName}</span>
                                    </>
                                  )}
                                  <span>·</span>
                                  <span>{q.topic || 'General'}</span>
                                  <span>·</span>
                                  <span>{q.difficulty || 'Medium'}</span>
                                  <span>·</span>
                                  <span className="font-bold text-slate-700">{q.marks || 1} mk</span>
                                  {q.session && (
                                    <>
                                      <span>·</span>
                                      <span>{q.session}</span>
                                    </>
                                  )}
                                  {q.term && (
                                    <>
                                      <span>·</span>
                                      <span>{q.term}</span>
                                    </>
                                  )}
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

              <div className="flex gap-2 justify-end pt-3 border-t shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => setIsConfigureExamModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSavingAdminExam}
                  onClick={() => submitAdminExam(true)}
                  className="px-4 py-2 text-xs font-bold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Printer size={13} className="text-blue-600" />
                  Save & Print Paper
                </button>
                <button
                  type="submit"
                  disabled={isSavingAdminExam}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#2563EB] hover:bg-blue-700 rounded-xl cursor-pointer shadow-sm disabled:opacity-50"
                >
                  {isSavingAdminExam
                    ? 'Saving...'
                    : adminExamForm.id
                      ? 'Save Exam Changes'
                      : 'Formulate & Approve Exam'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Malpractice Disciplinary Decision */}
      {isMalpracticeModalOpen && selectedMalpracticeResult && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 no-print">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between border-b pb-3 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                  <ShieldAlert size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Malpractice & Violation Adjudication</h3>
                  <p className="text-xs text-slate-500">Review security breach incidents and apply administrative disciplinary decision</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsMalpracticeModalOpen(false);
                  setSelectedMalpracticeResult(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto flex-1 space-y-4 pr-1">
              {/* Candidate & Exam Summary */}
              {(() => {
                const sObj = students.find(s => s.id === selectedMalpracticeResult.studentId || s.username === selectedMalpracticeResult.studentId);
                const eObj = exams.find(e => String(e.id) === String(selectedMalpracticeResult.examId));
                return (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Candidate</span>
                      <span className="font-bold text-slate-800">{sObj ? `${sObj.lastName}, ${sObj.firstName}` : (selectedMalpracticeResult.studentName || 'Student')}</span>
                      <span className="text-[11px] text-slate-500 block font-mono">Adm: {sObj?.admissionNo || selectedMalpracticeResult.admissionNo || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Examination Paper</span>
                      <span className="font-bold text-slate-800">{eObj?.title || 'Examination'}</span>
                      <span className="text-[11px] text-slate-500 block font-semibold">Raw Score: {selectedMalpracticeResult.score} / {selectedMalpracticeResult.totalPossible}</span>
                    </div>
                  </div>
                );
              })()}

              {/* Instances of Violations with Explanations */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <AlertTriangle size={14} className="text-rose-600" />
                    Flagged Security Incidents ({selectedMalpracticeResult.violations || 0} Total)
                  </h4>
                </div>

                {selectedMalpracticeResult.violationLogs && selectedMalpracticeResult.violationLogs.length > 0 ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {selectedMalpracticeResult.violationLogs.map((log: any, idx: number) => {
                      const timeStr = log.timestamp ? new Date(log.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Logged';
                      return (
                        <div key={idx} className="p-3 bg-rose-50/70 border border-rose-200/80 rounded-xl text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-rose-800 text-[11px] uppercase tracking-wide px-2 py-0.5 bg-rose-100/80 rounded border border-rose-300/60">
                              {log.type === 'TAB_SWITCH' ? 'Tab Switch / Minimized' : log.type === 'FULLSCREEN_EXIT' ? 'Fullscreen Exited' : log.type === 'WINDOW_BLUR' ? 'Window Lost Focus' : log.type || 'Violation'}
                            </span>
                            <span className="text-[10px] font-mono text-rose-600 font-bold">{timeStr} WAT</span>
                          </div>
                          <p className="text-[11px] text-slate-700 font-medium leading-relaxed">
                            {log.explanation || 'System security infraction recorded.'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                    <p className="font-semibold">{selectedMalpracticeResult.violations} security breach warnings registered by proctoring engine during exam session.</p>
                  </div>
                )}
              </div>

              {/* Administrative Decision Options */}
              <div className="space-y-2 pt-2 border-t">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Select Disciplinary Action
                </label>
                <div className="grid grid-cols-1 gap-2.5">
                  <label 
                    className={`p-3 border-2 rounded-xl flex items-start gap-3 cursor-pointer transition-all ${
                      malpracticeDecisionChoice === 'FAILED' 
                        ? 'border-rose-600 bg-rose-50/50' 
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="malpractice_decision"
                      value="FAILED"
                      checked={malpracticeDecisionChoice === 'FAILED'}
                      onChange={() => setMalpracticeDecisionChoice('FAILED')}
                      className="mt-1"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-rose-700 block">Fail Student for Examination Malpractice</span>
                      <span className="text-slate-500 text-[11px]">
                        Sets candidate's score to 0% and permanently records a Disciplinary Failure for Malpractice on the broadsheet ledger.
                      </span>
                    </div>
                  </label>

                  <label 
                    className={`p-3 border-2 rounded-xl flex items-start gap-3 cursor-pointer transition-all ${
                      malpracticeDecisionChoice === 'RESEAT_ALLOWED' 
                        ? 'border-emerald-600 bg-emerald-50/50' 
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="malpractice_decision"
                      value="RESEAT_ALLOWED"
                      checked={malpracticeDecisionChoice === 'RESEAT_ALLOWED'}
                      onChange={() => setMalpracticeDecisionChoice('RESEAT_ALLOWED')}
                      className="mt-1"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-emerald-700 block">Authorize Candidate Reseat (Reset Attempt)</span>
                      <span className="text-slate-500 text-[11px]">
                        Clears candidate's current result, resets authentication tokens and security lockouts, permitting the student to reseat the paper.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Administrative Notes / Remarks */}
              <div className="space-y-1 pt-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Disciplinary Notes & Administrative Remarks
                </label>
                <textarea
                  rows={3}
                  value={malpracticeNotes}
                  onChange={(e) => setMalpracticeNotes(e.target.value)}
                  placeholder="e.g. Reviewed CCTV / proctor logs. Violations corroborated; disqualified from this exam session."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsMalpracticeModalOpen(false);
                  setSelectedMalpracticeResult(null);
                }}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingMalpractice}
                onClick={handleSubmitMalpracticeDecision}
                className={`px-4 py-2 text-xs font-bold text-white rounded-xl shadow-sm cursor-pointer transition-all ${
                  malpracticeDecisionChoice === 'FAILED'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isSubmittingMalpractice ? 'Processing...' : 'Apply Disciplinary Decision'}
              </button>
            </div>
          </div>
        </div>
      )}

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

      {/* Dedicated Drag-and-Drop Bulk Question Import Modal for Admin */}
      <QuestionBulkImportModal
        isOpen={isQuestionBulkImportModalOpen}
        onClose={() => setIsQuestionBulkImportModalOpen(false)}
        onSuccess={() => {
          fetchQuestions();
        }}
        subjects={subjects}
        classes={classes}
        currentSession={schoolSettings?.currentSession || '2025/2026'}
        currentTerm={schoolSettings?.currentTerm || 'First Term'}
        token={token || ''}
        userRole="ADMIN"
        addToast={addToast}
      />

      {/* Dedicated Results Release Modal for Admin */}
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
            fetchResults();
          }}
          addToast={addToast}
        />
      )}

      {/* Live Invigilation Monitor Modal for Admin */}
      <LiveInvigilationModal
        isOpen={Boolean(liveMonitorExam)}
        onClose={() => setLiveMonitorExam(null)}
        examId={liveMonitorExam?.id || null}
        examTitle={liveMonitorExam?.title}
        token={token}
        rolePrefix="admin"
        addToast={addToast}
      />

      {/* Compact Printable Exam Question Paper & Marking Scheme Modal (Single & Batch Print) */}
      <PrintableExamPaperModal
        isOpen={Boolean(printablePaperExam || (printablePaperExamIds && printablePaperExamIds.length > 0) || printableMockExam || (printableMockBatch && printableMockBatch.length > 0))}
        onClose={() => {
          setPrintablePaperExam(null);
          setPrintablePaperExamIds(null);
          setPrintableMockExam(null);
          setPrintableMockBatch(null);
        }}
        examId={printablePaperExam?.id || null}
        examIds={printablePaperExamIds}
        mockExam={printableMockExam}
        mockExams={printableMockBatch}
        classes={classes}
        subjects={subjects}
        arms={arms}
        rolePrefix="admin"
        token={token}
        schoolSettings={schoolSettings}
        addToast={addToast}
      />

    </DashboardLayout>
  );
}
