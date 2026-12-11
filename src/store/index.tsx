/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { User, SchoolSetting, Class, Subject, Arm, Question, Exam, Result, AuditLog, ViolationLog, StudentTheoryResponse } from '../types';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

interface AppContextType {
  // Auth state
  user: User | null;
  token: string | null;
  login: (username: string, pass: string) => Promise<void>;
  register: (userData: any) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
  initializeApp: () => Promise<void>;

  // Global settings
  schoolSettings: SchoolSetting | null;
  updateSchoolSettings: (settings: SchoolSetting) => Promise<void>;
  refreshSettings: () => Promise<void>;

  // Routing
  currentPath: string;
  currentParams: Record<string, string>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  navigate: (path: string, params?: Record<string, string>) => void;

  // Metadata Cache
  classes: Class[];
  subjects: Subject[];
  arms: Arm[];
  fetchMetadata: () => Promise<void>;

  // Exam engine session state (client-side backup and status)
  activeExam: Exam | null;
  activeQuestions: any[];
  examAnswers: Record<string, string>; // questionId -> option
  examTheoryAnswers: Record<string, StudentTheoryResponse>; // questionId -> student theory response
  examTimeSpent: number; // in seconds
  examTimeRemaining: number; // in seconds
  examViolations: number;
  examViolationLogs: ViolationLog[];
  markedForReview: string[];
  scratchpadText: string;
  isCalculatorOpen: boolean;
  calculatorType: 'normal' | 'scientific';
  isScratchpadOpen: boolean;
  isExamNetworkPaused: boolean;
  setIsExamNetworkPaused: (paused: boolean) => void;
  checkExamNetworkConnection: () => Promise<boolean>;

  // Live Invigilation state
  extraTimeSeconds: number;
  isInvigilatorPaused: boolean;
  invigilatorPauseReason: string | null;
  latestProctorMessage: { message: string; at: string } | null;
  dismissProctorMessage: () => void;

  startExamSession: (examId: string, accessPasscode?: string) => Promise<void>;
  startMockExamSession: (mockExamId: string) => Promise<boolean>;
  updateExamAnswer: (questionId: string, answer: string) => void;
  updateExamTheoryAnswer: (questionId: string, response: StudentTheoryResponse) => void;
  setExamTheoryAnswers: React.Dispatch<React.SetStateAction<Record<string, StudentTheoryResponse>>>;
  toggleMarkedForReview: (questionId: string) => void;
  incrementTimeSpent: () => void;
  recordViolation: (type?: ViolationLog['type'], explanation?: string) => void;
  setScratchpadText: (text: string) => void;
  setCalculatorOpen: (open: boolean) => void;
  setCalculatorType: (type: 'normal' | 'scientific') => void;
  setScratchpadOpen: (open: boolean) => void;
  syncExamState: (overrides?: { violations?: number; violationLogs?: ViolationLog[]; timeSpent?: number }) => Promise<void>;
  submitExamSession: (options?: { isCancelled?: boolean; cancellationReason?: string }) => Promise<Result>;

  // Toast System
  toasts: ToastMessage[];
  addToast: (message: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
  removeToast: (id: string) => void;

  // Supabase PostgreSQL Sync State
  isSupabaseConnected: boolean;
  lastSyncedTime: string | null;
  checkSupabaseStatus: () => Promise<void>;

  // Startup Bootstrap Sequence State
  bootstrapStep: number;
  bootstrapStage: string;
  bootstrapMessage: string;
  bootstrapError: { stage: string; message: string; details?: any } | null;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [schoolSettings, setSchoolSettings] = useState<SchoolSetting | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Routing
  const [currentPath, setCurrentPath] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const page = params.get('page');
    return page ? `/${page}` : '/login';
  });
  const [currentParams, setCurrentParams] = useState<Record<string, string>>({});
  const [activeTab, setActiveTabState] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('tab') || '';
  });

  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    setCurrentParams(prev => {
      if (prev && (prev.tab || prev.justSubmitted)) {
        const next = { ...prev };
        delete next.tab;
        delete next.justSubmitted;
        return next;
      }
      return prev;
    });
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const page = currentPath.startsWith('/') ? currentPath.substring(1) : currentPath;
    
    if (page && page !== 'login') {
      params.set('page', page);
    } else {
      params.delete('page');
    }

    if (activeTab) {
      params.set('tab', activeTab);
    } else {
      params.delete('tab');
    }

    const newSearch = params.toString();
    const newUrl = `${window.location.pathname}${newSearch ? '?' + newSearch : ''}`;
    
    if (window.location.search !== `?${newSearch}` && (window.location.search !== '' || newSearch !== '')) {
      window.history.replaceState(null, '', newUrl);
    }
  }, [currentPath, activeTab]);

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const page = params.get('page');
      const tab = params.get('tab');
      if (page) {
        setCurrentPath(`/${page}`);
      }
      if (tab) {
        setActiveTabState(tab);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Metadata cache
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [arms, setArms] = useState<Arm[]>([]);

  // Exam session
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [activeQuestions, setActiveQuestions] = useState<any[]>([]);
  const [examAnswers, setExamAnswers] = useState<Record<string, string>>({});
  const [examTheoryAnswers, setExamTheoryAnswers] = useState<Record<string, StudentTheoryResponse>>({});
  const [examTimeSpent, setExamTimeSpent] = useState<number>(0);
  const [examTimeRemaining, setExamTimeRemaining] = useState<number>(0);
  const [examViolations, setExamViolations] = useState<number>(0);
  const [examViolationLogs, setExamViolationLogs] = useState<ViolationLog[]>([]);
  const [markedForReview, setMarkedForReview] = useState<string[]>([]);
  const [scratchpadText, setScratchpadTextState] = useState<string>('');
  const [isCalculatorOpen, setCalculatorOpen] = useState(false);
  const [calculatorType, setCalculatorType] = useState<'normal' | 'scientific'>('normal');
  const [isScratchpadOpen, setScratchpadOpen] = useState(false);
  const [isExamNetworkPaused, setIsExamNetworkPaused] = useState(false);
  const [extraTimeSeconds, setExtraTimeSeconds] = useState<number>(0);
  const [isInvigilatorPaused, setIsInvigilatorPaused] = useState<boolean>(false);
  const [invigilatorPauseReason, setInvigilatorPauseReason] = useState<string | null>(null);
  const [latestProctorMessage, setLatestProctorMessage] = useState<{ message: string; at: string } | null>(null);
  const theorySyncTimeoutRef = useRef<any>(null);

  // Refs to avoid stale closures in intervals and immediate telemetry syncs
  const activeExamRef = useRef<Exam | null>(null);
  const examAnswersRef = useRef<Record<string, string>>({});
  const examTheoryAnswersRef = useRef<Record<string, StudentTheoryResponse>>({});
  const examTimeSpentRef = useRef<number>(0);
  const examViolationsRef = useRef<number>(0);
  const examViolationLogsRef = useRef<ViolationLog[]>([]);
  const extraTimeSecondsRef = useRef<number>(0);
  const isInvigilatorPausedRef = useRef<boolean>(false);
  const lastProctorMessageAtRef = useRef<string | null>(null);
  const forceSubmitHandledRef = useRef<boolean>(false);

  useEffect(() => { activeExamRef.current = activeExam; }, [activeExam]);
  useEffect(() => { examAnswersRef.current = examAnswers; }, [examAnswers]);
  useEffect(() => { examTheoryAnswersRef.current = examTheoryAnswers; }, [examTheoryAnswers]);
  useEffect(() => { examTimeSpentRef.current = examTimeSpent; }, [examTimeSpent]);
  useEffect(() => { examViolationsRef.current = examViolations; }, [examViolations]);
  useEffect(() => { examViolationLogsRef.current = examViolationLogs; }, [examViolationLogs]);

  const dismissProctorMessage = () => setLatestProctorMessage(null);

  const resetInvigilationState = () => {
    setExtraTimeSeconds(0);
    extraTimeSecondsRef.current = 0;
    setIsInvigilatorPaused(false);
    isInvigilatorPausedRef.current = false;
    setInvigilatorPauseReason(null);
    setLatestProctorMessage(null);
    lastProctorMessageAtRef.current = null;
    forceSubmitHandledRef.current = false;
  };

  // Toast State
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Supabase Sync State
  const [isSupabaseConnected, setIsSupabaseConnected] = useState<boolean>(true);
  const [lastSyncedTime, setLastSyncedTime] = useState<string | null>(() => new Date().toLocaleTimeString());

  // Startup Bootstrap Sequence State
  const [bootstrapStep, setBootstrapStep] = useState<number>(1);
  const [bootstrapStage, setBootstrapStage] = useState<string>('INIT');
  const [bootstrapMessage, setBootstrapMessage] = useState<string>('Initializing application startup sequence...');
  const [bootstrapError, setBootstrapError] = useState<{ stage: string; message: string; details?: any } | null>(null);

  const addToast = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => removeToast(id), 5000);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Nav helper
  const navigate = (path: string, params: Record<string, string> = {}) => {
    setCurrentPath(path);
    setCurrentParams(params);
    if (params.tab) {
      setActiveTabState(params.tab);
    }
  };

  const initializeApp = async () => {
    setIsLoading(true);
    setBootstrapError(null);

    try {
      setBootstrapStep(1);
      setBootstrapStage('CONNECTING');
      setBootstrapMessage('Connecting to server...');
      await new Promise(r => setTimeout(r, 100));

      const bootRes = await fetch('/api/bootstrap');
      const bootData = await bootRes.json();

      if (!bootRes.ok || !bootData.success) {
        setIsSupabaseConnected(false);
        setBootstrapError({
          stage: bootData.stage || 'NETWORK_CONNECT',
          message: bootData.message || 'Unable to connect to the server',
          details: bootData.details
        });
        setIsLoading(false);
        return;
      }

      setBootstrapStep(2);
      setBootstrapStage('SETTINGS_LOADING');
      setBootstrapMessage('Loading school settings...');
      if (bootData.settings) {
        setSchoolSettings(bootData.settings);
      }
      await new Promise(r => setTimeout(r, 100));

      setBootstrapStep(3);
      setBootstrapStage('CONFIG_LOADING');
      setBootstrapMessage('Loading configuration...');
      await new Promise(r => setTimeout(r, 100));

      setBootstrapStep(4);
      setBootstrapStage('PREPARING');
      setBootstrapMessage('Preparing application...');
      await new Promise(r => setTimeout(r, 100));

      setBootstrapStep(5);
      setBootstrapStage('COMPLETE');
      setBootstrapMessage('Ready!');
      await new Promise(r => setTimeout(r, 100));

      setIsSupabaseConnected(true);
      setLastSyncedTime(new Date().toLocaleTimeString());

      const savedToken = localStorage.getItem('cbt_token');
      const savedUser = localStorage.getItem('cbt_user');
      if (savedToken && savedUser) {
        const parsedUser = JSON.parse(savedUser);
        setToken(savedToken);
        setUser(parsedUser);
        await fetchMetadata();

        // Check for active ongoing exam session in Supabase to resume after page refresh
        if (parsedUser.role === 'STUDENT') {
          try {
            const activeRes = await fetch('/api/student/exams/active-session', {
              headers: { 'Authorization': `Bearer ${savedToken}` }
            });
            if (activeRes.ok) {
              const activeData = await activeRes.json();
              if (activeData.activeSession) {
                const sess = activeData.activeSession;
                setActiveExam(sess.exam);
                activeExamRef.current = sess.exam;
                setActiveQuestions(sess.questions);
                setExamAnswers(sess.savedSession?.responses || {});
                setExamTheoryAnswers(sess.savedSession?.theoryResponses || {});
                setExamTimeSpent(sess.savedSession?.timeSpent || 0);
                examTimeSpentRef.current = sess.savedSession?.timeSpent || 0;
                setExamTimeRemaining(sess.timeRemaining);
                setExamViolations(sess.savedSession?.violations || 0);
                setExamViolationLogs(sess.savedSession?.violationLogs || []);

                const restoredExtra = Number(sess.savedSession?.extraTimeSeconds || 0);
                setExtraTimeSeconds(restoredExtra);
                extraTimeSecondsRef.current = restoredExtra;
                const restoredPaused = Boolean(sess.savedSession?.isPaused);
                setIsInvigilatorPaused(restoredPaused);
                isInvigilatorPausedRef.current = restoredPaused;
                setInvigilatorPauseReason(restoredPaused ? (sess.savedSession?.pauseReason || 'Session paused by examination invigilator.') : null);
                if (sess.savedSession?.proctorMessage && sess.savedSession?.proctorMessageAt) {
                  lastProctorMessageAtRef.current = sess.savedSession.proctorMessageAt;
                  setLatestProctorMessage({
                    message: sess.savedSession.proctorMessage,
                    at: sess.savedSession.proctorMessageAt
                  });
                } else {
                  lastProctorMessageAtRef.current = null;
                  setLatestProctorMessage(null);
                }
                forceSubmitHandledRef.current = false;

                addToast('Ongoing exam session recovered from Supabase. Resumed successfully!', 'info');
                navigate('/student/exam');
              }
            }
          } catch (e) {
            console.warn('[Session Recovery Warning]:', e);
          }
        }
      }
    } catch (err: any) {
      setIsSupabaseConnected(false);
      setBootstrapError({
        stage: 'NETWORK_CONNECT',
        message: err?.message || 'Database connection error',
        details: String(err)
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    initializeApp();
  }, []);

  const refreshSettings = async () => {
    try {
      const res = await fetch('/api/admin/settings');
      if (res.ok) {
        const data = await res.json();
        setSchoolSettings(data);
      }
    } catch (e) {
      console.error('Error fetching settings', e);
    }
  };

  const updateSchoolSettings = async (settings: SchoolSetting) => {
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        const data = await res.json();
        setSchoolSettings(data.settings);
        addToast('Settings updated successfully', 'success');
      } else {
        const err = await res.json();
        addToast(err.error || 'Failed to update settings', 'error');
      }
    } catch (e) {
      addToast('Network connection issue', 'error');
    }
  };

  const fetchMetadata = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [classesRes, subjectsRes, armsRes] = await Promise.all([
        fetch('/api/admin/classes', { headers }),
        fetch('/api/admin/subjects', { headers }),
        fetch('/api/admin/arms', { headers })
      ]);

      if (classesRes.ok) setClasses(await classesRes.json());
      if (subjectsRes.ok) setSubjects(await subjectsRes.json());
      if (armsRes.ok) setArms(await armsRes.json());
    } catch (e) {
      console.error('Error caching metadata', e);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMetadata();
    }
  }, [token]);

  const login = async (username: string, pass: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password: pass })
      });
      if (res.ok) {
        const data = await res.json();
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('cbt_token', data.token);
        localStorage.setItem('cbt_user', JSON.stringify(data.user));
        addToast(`Welcome back, ${data.user.firstName}!`, 'success');

        if (data.user.role === 'ADMIN') {
          navigate('/admin');
        } else if (data.user.role === 'TEACHER') {
          navigate('/teacher');
        } else {
          navigate('/student');
        }
      } else {
        let errMsg = 'Invalid username or password';
        const rawText = await res.text().catch(() => '');
        if (rawText) {
          try {
            const err = JSON.parse(rawText);
            if (err && err.error) errMsg = err.error;
            else errMsg = rawText;
          } catch {
            errMsg = rawText;
          }
        }
        throw new Error(errMsg);
      }
    } catch (e: any) {
      addToast(e.message, 'error');
      throw e;
    }
  };

  const register = async (userData: any) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
      if (res.ok) {
        const data = await res.json();
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('cbt_token', data.token);
        localStorage.setItem('cbt_user', JSON.stringify(data.user));
        addToast(`Account created! Welcome, ${data.user.firstName}!`, 'success');

        if (data.user.role === 'ADMIN') {
          navigate('/admin');
        } else if (data.user.role === 'TEACHER') {
          navigate('/teacher');
        } else {
          navigate('/student');
        }
      } else {
        const rawText = await res.text().catch(() => '');
        let errMsg = 'Registration failed';
        if (rawText) {
          try {
            const err = JSON.parse(rawText);
            if (err && err.error) errMsg = err.error;
            else errMsg = rawText;
          } catch {
            errMsg = rawText;
          }
        }
        throw new Error(errMsg);
      }
    } catch (e: any) {
      addToast(e.message, 'error');
      throw e;
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('cbt_token');
    localStorage.removeItem('cbt_user');
    localStorage.removeItem('cbt_active_exam');
    localStorage.removeItem('cbt_active_questions');
    // Clear exam session
    setActiveExam(null);
    activeExamRef.current = null;
    setActiveQuestions([]);
    setExamAnswers({});
    setExamTheoryAnswers({});
    setExamViolationLogs([]);
    setExamViolations(0);
    setIsExamNetworkPaused(false);
    resetInvigilationState();
    addToast('Logged out successfully', 'info');
    navigate('/login');
  };

  // Exam Operations
  const startExamSession = async (examId: string, accessPasscode?: string) => {
    try {
      const url = accessPasscode
        ? `/api/student/exams/${examId}/start?token=${encodeURIComponent(accessPasscode.trim().toUpperCase())}`
        : `/api/student/exams/${examId}/start`;
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setActiveExam(data.exam);
        activeExamRef.current = data.exam;
        setActiveQuestions(data.questions);
        
        // Restore previous responses if session was ongoing
        const savedSession = data.savedSession;
        if (savedSession) {
          setExamAnswers(savedSession.responses || {});
          setExamTheoryAnswers(savedSession.theoryResponses || {});
          const spent = savedSession.timeSpent || 0;
          setExamTimeSpent(spent);
          examTimeSpentRef.current = spent;
          setExamViolations(savedSession.violations || 0);
          setExamViolationLogs(savedSession.violationLogs || []);
          const extra = Number(savedSession.extraTimeSeconds || 0);
          setExtraTimeSeconds(extra);
          extraTimeSecondsRef.current = extra;
          const remaining = savedSession.timeRemaining ?? Math.max(0, data.exam.duration * 60 + extra - spent);
          setExamTimeRemaining(remaining);

          const paused = Boolean(savedSession.isPaused);
          setIsInvigilatorPaused(paused);
          isInvigilatorPausedRef.current = paused;
          setInvigilatorPauseReason(paused ? (savedSession.pauseReason || 'Session paused by examination invigilator.') : null);
          if (savedSession.proctorMessage && savedSession.proctorMessageAt) {
            lastProctorMessageAtRef.current = savedSession.proctorMessageAt;
            setLatestProctorMessage({
              message: savedSession.proctorMessage,
              at: savedSession.proctorMessageAt
            });
          } else {
            lastProctorMessageAtRef.current = null;
            setLatestProctorMessage(null);
          }
        } else {
          setExamAnswers({});
          setExamTheoryAnswers({});
          setExamTimeSpent(0);
          examTimeSpentRef.current = 0;
          setExamTimeRemaining(data.exam.duration * 60);
          setExamViolations(0);
          setExamViolationLogs([]);
          resetInvigilationState();
        }

        forceSubmitHandledRef.current = false;
        setIsExamNetworkPaused(false);
        setMarkedForReview([]);
        setScratchpadTextState('');
        setCalculatorOpen(false);
        setScratchpadOpen(false);

        addToast('Exam session initiated successfully. Good luck!', 'info');
        navigate('/student/exam');
      } else {
        const err = await res.json();
        addToast(err.error || 'Could not start exam', 'error');
      }
    } catch (e) {
      addToast('Failed to connect to testing server', 'error');
    }
  };

  const startMockExamSession = async (mockExamId: string): Promise<boolean> => {
    if (user?.role !== 'STUDENT') {
      addToast('Teachers and Administrators cannot take exams. Educators manage mock exams via the Teacher Panel.', 'warning');
      return false;
    }
    try {
      const res = await fetch(`/api/mock-exams/${mockExamId}/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setActiveExam(data.exam);
        activeExamRef.current = data.exam;
        setActiveQuestions(data.questions);

        const savedSession = data.savedSession;
        if (savedSession) {
          setExamAnswers(savedSession.responses || {});
          setExamTheoryAnswers({});
          setExamTimeSpent(savedSession.timeSpent || 0);
          examTimeSpentRef.current = savedSession.timeSpent || 0;
          setExamViolations(0);
          setExamViolationLogs([]);
          const remaining = data.timeRemaining ?? (data.exam.duration * 60 - (savedSession.timeSpent || 0));
          setExamTimeRemaining(remaining);
        } else {
          setExamAnswers({});
          setExamTheoryAnswers({});
          setExamTimeSpent(0);
          examTimeSpentRef.current = 0;
          setExamTimeRemaining(data.exam.duration * 60);
          setExamViolations(0);
          setExamViolationLogs([]);
        }

        resetInvigilationState();
        setMarkedForReview([]);
        setScratchpadTextState('');
        setCalculatorOpen(false);
        setScratchpadOpen(false);
        setIsExamNetworkPaused(false);

        addToast('Mock practice exam initiated. Strictly adhere to exam rules. Good luck!', 'info');
        navigate('/student/exam');
        return true;
      } else {
        const err = await res.json().catch(() => ({}));
        addToast(err.error || 'Could not start mock exam', 'error');
        return false;
      }
    } catch (e) {
      addToast('Failed to connect to testing server', 'error');
      return false;
    }
  };

  const applyProctorDirectives = (data: any) => {
    if (!data || typeof data !== 'object') return;

    if (data.forceSubmitted) {
      if (forceSubmitHandledRef.current) return;
      forceSubmitHandledRef.current = true;
      const examSnapshot = activeExamRef.current;

      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }

      setActiveExam(null);
      activeExamRef.current = null;
      setActiveQuestions([]);
      setExamAnswers({});
      setExamTheoryAnswers({});
      setExamViolationLogs([]);
      setExamViolations(0);
      setIsExamNetworkPaused(false);
      resetInvigilationState();

      const r = data.result;
      const isReleased = r?.resultsReleased !== false && r?.score !== null && r?.score !== undefined;
      addToast('Your examination was submitted by the invigilator.', 'info');
      navigate('/student', {
        tab: 'dashboard',
        justSubmitted: 'true',
        resultsReleased: isReleased ? 'true' : 'false',
        submittedScore: isReleased ? String(r.score) : '',
        submittedTotal: isReleased ? String(r.totalPossible) : '',
        submittedExamTitle: examSnapshot?.title || '',
        submittedExamId: String(examSnapshot?.id || ''),
        forceSubmitted: 'true'
      });
      return;
    }

    const serverPaused = Boolean(data.isPaused);
    if (serverPaused !== isInvigilatorPausedRef.current) {
      isInvigilatorPausedRef.current = serverPaused;
      setIsInvigilatorPaused(serverPaused);
      if (serverPaused) {
        setInvigilatorPauseReason(data.pauseReason || 'Session paused by examination invigilator.');
        addToast('Exam session paused by invigilator. Your timer is frozen.', 'warning');
      } else {
        setInvigilatorPauseReason(null);
        addToast('Exam session resumed by invigilator. You may continue.', 'success');
      }
    } else if (serverPaused && data.pauseReason) {
      setInvigilatorPauseReason(data.pauseReason);
    }

    if (typeof data.extraTimeSeconds === 'number') {
      const prevExtra = extraTimeSecondsRef.current;
      const nextExtra = data.extraTimeSeconds;
      if (nextExtra !== prevExtra) {
        extraTimeSecondsRef.current = nextExtra;
        setExtraTimeSeconds(nextExtra);
        if (nextExtra > prevExtra) {
          const addedSecs = nextExtra - prevExtra;
          const addedMins = Math.round(addedSecs / 60);
          addToast(
            `Invigilator granted you +${addedSecs % 60 === 0 ? `${addedMins} min(s)` : `${addedSecs} sec(s)`} extra time!`,
            'info'
          );
        }
        const curExam = activeExamRef.current;
        if (curExam) {
          setExamTimeRemaining(Math.max(0, curExam.duration * 60 + nextExtra - examTimeSpentRef.current));
        }
      }
    }

    if (data.proctorMessage && data.proctorMessageAt && data.proctorMessageAt !== lastProctorMessageAtRef.current) {
      lastProctorMessageAtRef.current = data.proctorMessageAt;
      setLatestProctorMessage({
        message: data.proctorMessage,
        at: data.proctorMessageAt
      });
      addToast(`Invigilator Notice: ${data.proctorMessage}`, 'info');
    }
  };

  // Function to live-save an answer directly to Supabase
  const persistAnswerDirectToSupabase = async (payload: {
    type: 'OBJECTIVE' | 'THEORY';
    questionId: string;
    answer?: string;
    theoryResponse?: StudentTheoryResponse;
  }) => {
    const curExam = activeExamRef.current;
    if (!curExam || !token) return;
    try {
      if ((curExam as any).isMock) {
        const res = await fetch(`/api/mock-exams/${curExam.id}/live-answer`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            questionId: payload.questionId,
            answer: payload.answer,
            timeSpent: examTimeSpentRef.current
          })
        });
        if (!res.ok) {
          throw new Error('Server status ' + res.status);
        }
        if (isExamNetworkPaused) {
          setIsExamNetworkPaused(false);
        }
        return;
      }

      const res = await fetch(`/api/student/exams/${curExam.id}/live-answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          type: payload.type,
          questionId: payload.questionId,
          answer: payload.answer,
          theoryResponse: payload.theoryResponse,
          timeSpent: examTimeSpentRef.current,
          violations: examViolationsRef.current,
          violationLogs: examViolationLogsRef.current
        })
      });
      if (!res.ok) {
        throw new Error('Server status ' + res.status);
      }
      if (isExamNetworkPaused) {
        setIsExamNetworkPaused(false);
      }
      const data = await res.json().catch(() => null);
      if (data) {
        applyProctorDirectives(data);
      }
    } catch (err) {
      console.warn('[Live Sync Connection Interruption]:', err);
      // Immediately pause the exam timer to preserve the student's time
      setIsExamNetworkPaused(true);
    }
  };

  const updateExamAnswer = (questionId: string, answer: string) => {
    setExamAnswers(prev => ({ ...prev, [questionId]: answer }));
    // Immediately persist selected option directly to Supabase
    persistAnswerDirectToSupabase({
      type: 'OBJECTIVE',
      questionId,
      answer
    });
  };

  const updateExamTheoryAnswer = (questionId: string, response: StudentTheoryResponse) => {
    setExamTheoryAnswers(prev => ({ ...prev, [questionId]: response }));
    
    // Keystroke live sync: flush every keystroke to Supabase (debounced 350ms to ensure smooth typing)
    if (theorySyncTimeoutRef.current) {
      clearTimeout(theorySyncTimeoutRef.current);
    }
    theorySyncTimeoutRef.current = setTimeout(() => {
      persistAnswerDirectToSupabase({
        type: 'THEORY',
        questionId,
        theoryResponse: response
      });
    }, 350);
  };

  const checkExamNetworkConnection = async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        setIsExamNetworkPaused(false);
        if (activeExam) {
          syncExamState();
        }
        return true;
      }
      return false;
    } catch {
      setIsExamNetworkPaused(true);
      return false;
    }
  };

  useEffect(() => {
    const handleOnline = () => {
      checkExamNetworkConnection();
    };
    const handleOffline = () => {
      if (activeExam) {
        setIsExamNetworkPaused(true);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [activeExam]);

  const toggleMarkedForReview = (questionId: string) => {
    setMarkedForReview(prev => {
      if (prev.includes(questionId)) {
        return prev.filter(id => id !== questionId);
      } else {
        return [...prev, questionId];
      }
    });
  };

  const incrementTimeSpent = () => {
    setExamTimeSpent(prev => {
      const nextTime = prev + 1;
      examTimeSpentRef.current = nextTime;
      const curExam = activeExamRef.current;
      if (curExam) {
        const totalAllocatedSeconds = curExam.duration * 60 + extraTimeSecondsRef.current;
        setExamTimeRemaining(Math.max(0, totalAllocatedSeconds - nextTime));
      }
      return nextTime;
    });
  };

  const recordViolation = (type: ViolationLog['type'] = 'FULLSCREEN_EXIT', explanation?: string) => {
    if (isInvigilatorPausedRef.current) return;
    const defaultExplanations: Record<string, string> = {
      'FULLSCREEN_EXIT': 'Candidate exited fullscreen mode',
      'TAB_SWITCH': 'Candidate switched browser tab or minimized window',
      'WINDOW_BLUR': 'Candidate switched active application window',
      'FOCUS_LOST': 'Candidate clicked outside examination interface',
      'DEV_TOOLS': 'Candidate attempted keyboard shortcuts or developer tools'
    };
    const expl = explanation || defaultExplanations[type] || 'Security violation detected';
    const newLog: ViolationLog = {
      timestamp: new Date().toISOString(),
      type,
      explanation: expl
    };

    const nextCount = examViolationsRef.current + 1;
    const nextLogs = [...examViolationLogsRef.current, newLog];
    examViolationsRef.current = nextCount;
    examViolationLogsRef.current = nextLogs;
    setExamViolations(nextCount);
    setExamViolationLogs(nextLogs);
    addToast(`Security Warning: ${expl}`, 'warning');

    // Immediately push security violation to Supabase for live invigilator visibility
    void syncExamState({ violations: nextCount, violationLogs: nextLogs });
  };

  const setScratchpadText = (text: string) => {
    setScratchpadTextState(text);
  };

  // Sync state to backend
  const syncExamState = async (overrides?: { violations?: number; violationLogs?: ViolationLog[]; timeSpent?: number }) => {
    const curExam = activeExamRef.current;
    if (!curExam || !token) return;
    try {
      if ((curExam as any).isMock) {
        await fetch(`/api/mock-exams/${curExam.id}/live-answer`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            responses: examAnswersRef.current,
            timeSpent: overrides?.timeSpent ?? examTimeSpentRef.current
          })
        });
        return;
      }

      const res = await fetch(`/api/student/exams/${curExam.id}/heartbeat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          responses: examAnswersRef.current,
          theoryResponses: examTheoryAnswersRef.current,
          timeSpent: overrides?.timeSpent ?? examTimeSpentRef.current,
          violations: overrides?.violations ?? examViolationsRef.current,
          violationLogs: overrides?.violationLogs ?? examViolationLogsRef.current
        })
      });
      if (res.ok) {
        if (isExamNetworkPaused) {
          setIsExamNetworkPaused(false);
        }
        const data = await res.json().catch(() => null);
        if (data) {
          applyProctorDirectives(data);
        }
      }
    } catch (e) {
      console.warn('Heartbeat failure');
    }
  };

  const submitExamSession = async (options?: { isCancelled?: boolean; cancellationReason?: string }): Promise<Result> => {
    if (!activeExam) throw new Error('No active exam session');

    if ((activeExam as any).isMock) {
      const res = await fetch(`/api/mock-exams/${activeExam.id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          responses: options?.isCancelled ? {} : examAnswers,
          timeSpent: examTimeSpent
        })
      });
      if (res.ok) {
        const data = await res.json();
        addToast(data.reviewMessage || `Mock exam completed! Score: ${data.result.score}/${data.result.totalPossible} (${data.result.percentage}%)`, 'success');
        
        setActiveExam(null);
        activeExamRef.current = null;
        setActiveQuestions([]);
        setExamAnswers({});
        setExamTheoryAnswers({});
        setExamViolationLogs([]);
        setExamViolations(0);
        resetInvigilationState();
        return data.result as any;
      } else {
        const err = await res.json().catch(() => ({}));
        addToast(err.error || 'Failed to submit mock exam', 'error');
        setActiveExam(null);
        activeExamRef.current = null;
        setActiveQuestions([]);
        setExamAnswers({});
        setExamTheoryAnswers({});
        setExamViolationLogs([]);
        setExamViolations(0);
        resetInvigilationState();
        navigate('/student');
        throw new Error(err.error || 'Failed to submit mock exam');
      }
    }

    const submissionPayload = {
      responses: options?.isCancelled ? {} : examAnswers,
      theoryResponses: options?.isCancelled ? {} : examTheoryAnswers,
      timeSpent: examTimeSpent,
      violations: examViolations,
      violationLogs: examViolationLogs,
      isCancelled: options?.isCancelled ?? false,
      cancellationReason: options?.cancellationReason || ''
    };

    const res = await fetch(`/api/student/exams/${activeExam.id}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(submissionPayload)
    });
    if (res.ok) {
      const data = await res.json();
      if (options?.isCancelled) {
        addToast('Exam has been cancelled. A score of 0 has been recorded.', 'error');
      } else if (data?.result?.resultsReleased === true) {
        addToast(`Exam submitted successfully! Score: ${data.result.score}/${data.result.totalPossible}`, 'success');
      }
      
      setActiveExam(null);
      activeExamRef.current = null;
      setActiveQuestions([]);
      setExamAnswers({});
      setExamTheoryAnswers({});
      setExamViolationLogs([]);
      setExamViolations(0);
      resetInvigilationState();
      return data.result;
    } else {
      const err = await res.json();
      addToast(err.error || 'Failed to submit exam', 'error');
      setActiveExam(null);
      activeExamRef.current = null;
      setActiveQuestions([]);
      setExamAnswers({});
      setExamTheoryAnswers({});
      setExamViolationLogs([]);
      setExamViolations(0);
      resetInvigilationState();
      navigate('/student');
      throw new Error(err.error || 'Failed to submit exam');
    }
  };

  // Check Supabase Database connection status
  const checkSupabaseStatus = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/supabase/status', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setIsSupabaseConnected(Boolean(data.success));
        setLastSyncedTime(new Date().toLocaleTimeString());
      } else {
        setIsSupabaseConnected(false);
      }
    } catch (e) {
      console.warn('Could not query Supabase database status', e);
      setIsSupabaseConnected(false);
    }
  };

  useEffect(() => {
    if (token) {
      checkSupabaseStatus();
    }
  }, [token]);

  return (
    <AppContext.Provider value={{
      user, token, login, register, logout, isLoading, initializeApp,
      schoolSettings, updateSchoolSettings, refreshSettings,
      currentPath, currentParams, activeTab, setActiveTab, navigate,
      classes, subjects, arms, fetchMetadata,
      activeExam, activeQuestions, examAnswers, examTheoryAnswers, examTimeSpent, examTimeRemaining, examViolations, examViolationLogs,
      markedForReview, scratchpadText, isCalculatorOpen, calculatorType, isScratchpadOpen,
      isExamNetworkPaused, setIsExamNetworkPaused, checkExamNetworkConnection,
      extraTimeSeconds, isInvigilatorPaused, invigilatorPauseReason, latestProctorMessage, dismissProctorMessage,
      startExamSession, startMockExamSession, updateExamAnswer, updateExamTheoryAnswer, setExamTheoryAnswers, toggleMarkedForReview, incrementTimeSpent, recordViolation,
      setScratchpadText, setCalculatorOpen, setCalculatorType, setScratchpadOpen, syncExamState, submitExamSession,
      toasts, addToast, removeToast,
      isSupabaseConnected, lastSyncedTime, checkSupabaseStatus,
      bootstrapStep, bootstrapStage, bootstrapMessage, bootstrapError
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
