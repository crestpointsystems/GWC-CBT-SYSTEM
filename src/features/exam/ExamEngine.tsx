/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../store';
import { 
  Calculator, FileText, AlertTriangle, Play, HelpCircle, ChevronLeft, 
  ChevronRight, Bookmark, LogOut, CheckCircle2, ShieldAlert, Monitor,
  Layers, BookOpen, PenTool, WifiOff, RefreshCw, Wifi, PauseCircle, Megaphone, X
} from 'lucide-react';
import CalculatorComponent from '../../components/Calculator';
import NotepadComponent from '../../components/Notepad';
import FullscreenToggle from '../../components/FullscreenToggle';
import { WatClock } from '../../components/WatClock';
import TheoryExamEngine from './TheoryExamEngine';
import RichTextDisplay from '../../components/common/RichTextDisplay';

export default function ExamEngine() {
  const { 
    token, user, activeExam, activeQuestions, examAnswers, examTheoryAnswers, examTimeSpent, 
    examTimeRemaining, examViolations, markedForReview, scratchpadText,
    isCalculatorOpen, calculatorType, isScratchpadOpen,
    isExamNetworkPaused, setIsExamNetworkPaused, checkExamNetworkConnection,
    extraTimeSeconds, isInvigilatorPaused, invigilatorPauseReason, latestProctorMessage, dismissProctorMessage,
    updateExamAnswer, updateExamTheoryAnswer, toggleMarkedForReview, incrementTimeSpent, recordViolation,
    setScratchpadText, setCalculatorOpen, setCalculatorType, setScratchpadOpen,
    syncExamState, submitExamSession, navigate, addToast
  } = useApp();

  const isHybrid = activeExam?.examType === 'HYBRID';
  const isTheoryOnly = activeExam?.examType === 'THEORY_ONLY';
  const isObjectiveOnly = activeExam?.examType === 'OBJECTIVE_ONLY' || (!activeExam?.examType && !isHybrid && !isTheoryOnly);

  const [activeSection, setActiveSection] = useState<'obj' | 'theory'>(isTheoryOnly ? 'theory' : 'obj');
  const [hasSelectedInitialSection, setHasSelectedInitialSection] = useState(!isHybrid);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [isFullscreenActive, setIsFullscreenActive] = useState(false);
  const [isSubmitConfirmOpen, setIsSubmitConfirmOpen] = useState(false);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);

  // Fullscreen 10-second countdown grace period
  const [fsGraceRemaining, setFsGraceRemaining] = useState<number>(10);
  const [isFsGraceActive, setIsFsGraceActive] = useState<boolean>(false);
  const fsCountdownTimerRef = useRef<any>(null);
  const isSubmittingRef = useRef<boolean>(false);
  const isInvigilatorPausedRef = useRef<boolean>(isInvigilatorPaused);

  useEffect(() => {
    isInvigilatorPausedRef.current = isInvigilatorPaused;
    if (isInvigilatorPaused && fsCountdownTimerRef.current) {
      clearInterval(fsCountdownTimerRef.current);
      fsCountdownTimerRef.current = null;
      setIsFsGraceActive(false);
    }
  }, [isInvigilatorPaused]);

  // Timer interval
  useEffect(() => {
    if (!activeExam) {
      navigate('/student');
      return;
    }

    // Freeze exam timer if network is unstable/disconnected or paused by invigilator
    if (isExamNetworkPaused || isInvigilatorPaused) {
      return;
    }

    const interval = setInterval(() => {
      incrementTimeSpent();
    }, 1000);

    return () => clearInterval(interval);
  }, [activeExam, isExamNetworkPaused, isInvigilatorPaused]);

  // Auto-reconnect poller while network is paused
  useEffect(() => {
    if (!isExamNetworkPaused) return;

    const retryInterval = setInterval(async () => {
      await checkExamNetworkConnection();
    }, 3000);

    return () => clearInterval(retryInterval);
  }, [isExamNetworkPaused]);

  // Fast live-invigilation heartbeat sync to server (every 8 seconds)
  useEffect(() => {
    if (!activeExam || isExamNetworkPaused) return;
    const interval = setInterval(() => {
      syncExamState();
    }, 8000);

    return () => clearInterval(interval);
  }, [activeExam, isExamNetworkPaused]);

  // Time warnings
  useEffect(() => {
    if (examTimeRemaining === 600) { // 10 mins
      addToast('Attention! 10 minutes remaining on your test paper.', 'warning');
    } else if (examTimeRemaining === 300) { // 5 mins
      addToast('Alert! 5 minutes remaining. Prepare to submit.', 'warning');
    } else if (examTimeRemaining === 60) { // 1 min
      addToast('Critical Alert! Only 1 minute remaining. Auto-submit is imminent.', 'error');
    } else if (examTimeRemaining === 1 && activeExam) {
      // Auto-submit on expiration
      addToast('Duration expired. Forcing automated submission of test sheet...', 'error');
      handleForceAutoSubmit();
    }
  }, [examTimeRemaining]);

  // Fullscreen and Security Lockers
  const enterFullscreenMode = () => {
    const docEl = document.documentElement;
    if (docEl.requestFullscreen) {
      docEl.requestFullscreen()
        .then(() => {
          setIsFullscreenActive(true);
          setIsFsGraceActive(false);
          setFsGraceRemaining(10);
          if (fsCountdownTimerRef.current) {
            clearInterval(fsCountdownTimerRef.current);
            fsCountdownTimerRef.current = null;
          }
        })
        .catch(() => {
          addToast('Could not enter exclusive fullscreen mode. Ensure browser supports standard frames.', 'warning');
        });
    }
  };

  const handleCancelExamDueToFullscreen = async () => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitLoading(true);
    setIsFsGraceActive(false);
    if (fsCountdownTimerRef.current) {
      clearInterval(fsCountdownTimerRef.current);
      fsCountdownTimerRef.current = null;
    }

    try {
      const cancellationReason = 'Candidate exited fullscreen mode and failed to return within 10 seconds.';
      const finalResult = await submitExamSession({
        isCancelled: true,
        cancellationReason
      });

      if (document.fullscreenElement) {
        document.exitFullscreen().catch(e => console.log(e));
      }

      navigate('/student', { 
        tab: 'dashboard',
        justSubmitted: 'true',
        resultsReleased: 'true',
        submittedScore: '0', 
        submittedTotal: String(finalResult?.totalPossible || activeQuestions.length),
        submittedExamTitle: activeExam.title,
        submittedExamId: String(activeExam.id),
        isCancelled: 'true',
        cancellationReason
      });

      addToast('EXAM CANCELLED: Candidate left fullscreen mode and failed to resume within 10 seconds. Score of 0 recorded.', 'error');
    } catch (e: any) {
      console.error(e);
      addToast(e.message || 'Exam cancelled.', 'error');
    } finally {
      setIsSubmitLoading(false);
    }
  };

  useEffect(() => {
    if (!activeExam || !activeExam.enforceFullScreen) return;

    // Visibility Listener for tab switching
    const handleVisibilityChange = () => {
      if (document.hidden && !isInvigilatorPausedRef.current && !isSubmittingRef.current) {
        recordViolation('TAB_SWITCH', 'Candidate switched browser tab or minimized window');
      }
    };

    // Blur listener for window focus lose
    const handleWindowBlur = () => {
      if (!isInvigilatorPausedRef.current && !isSubmittingRef.current) {
        recordViolation('WINDOW_BLUR', 'Window lost focus or application switched');
      }
    };

    // Fullscreen change listener
    const handleFSChange = () => {
      const isCurrentlyFS = !!document.fullscreenElement;
      setIsFullscreenActive(isCurrentlyFS);

      if (isCurrentlyFS) {
        // Candidate is compliant
        setIsFsGraceActive(false);
        setFsGraceRemaining(10);
        if (fsCountdownTimerRef.current) {
          clearInterval(fsCountdownTimerRef.current);
          fsCountdownTimerRef.current = null;
        }
      } else {
        // Candidate exited fullscreen
        if (isSubmittingRef.current || isInvigilatorPausedRef.current) return;
        recordViolation('FULLSCREEN_EXIT', 'Candidate exited fullscreen mode');
        addToast('Security Alert: You exited fullscreen mode! Resume within 10 seconds or exam will be cancelled with a score of 0.', 'error');
        
        setIsFsGraceActive(true);
        setFsGraceRemaining(10);

        if (fsCountdownTimerRef.current) {
          clearInterval(fsCountdownTimerRef.current);
        }

        let remaining = 10;
        fsCountdownTimerRef.current = setInterval(() => {
          if (isInvigilatorPausedRef.current) return;
          remaining -= 1;
          setFsGraceRemaining(remaining);
          if (remaining <= 0) {
            clearInterval(fsCountdownTimerRef.current);
            fsCountdownTimerRef.current = null;
            handleCancelExamDueToFullscreen();
          }
        }, 1000);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFSChange);

    // Enter fullscreen initially
    enterFullscreenMode();

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFSChange);
      if (fsCountdownTimerRef.current) {
        clearInterval(fsCountdownTimerRef.current);
        fsCountdownTimerRef.current = null;
      }
    };
  }, [activeExam]);

  // Global Keyboard Shortcuts (A, B, C, D, E for options, N for Next, P for Prev, S for Submit)
  useEffect(() => {
    if (!activeExam || activeQuestions.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isInvigilatorPaused || isExamNetworkPaused) return;
      // Don't intercept when user is typing in input or textarea (e.g. fill-in-the-blank or scratchpad)
      const targetTag = (e.target as HTMLElement)?.tagName?.toUpperCase();
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) {
        return;
      }

      const key = e.key.toUpperCase();
      if (['A', 'B', 'C', 'D', 'E'].includes(key)) {
        e.preventDefault();
        const currentQ = activeQuestions[currentIdx];
        if (currentQ) {
          updateExamAnswer(currentQ.id, key);
        }
      } else if (key === 'N') {
        e.preventDefault();
        setCurrentIdx(prev => Math.min(activeQuestions.length - 1, prev + 1));
      } else if (key === 'P') {
        e.preventDefault();
        setCurrentIdx(prev => Math.max(0, prev - 1));
      } else if (key === 'S') {
        e.preventDefault();
        setIsSubmitConfirmOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeExam, activeQuestions, currentIdx, isInvigilatorPaused, isExamNetworkPaused]);

  if (!activeExam || (!isTheoryOnly && activeQuestions.length === 0)) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 text-xs text-slate-400 font-bold">
        Loading exam assets...
      </div>
    );
  }

  const currentQuestion = activeQuestions[currentIdx];
  const selectedAnswer = currentQuestion ? examAnswers[currentQuestion.id] || '' : '';

  const isTheoryQAnswered = (qId: string) => {
    const ans = examTheoryAnswers[qId];
    if (!ans) return false;
    if (ans.text && ans.text.trim().length > 0) return true;
    if (ans.subPartTexts) {
      return Object.values(ans.subPartTexts).some(val => val && val.trim().length > 0);
    }
    return false;
  };

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(remainingSecs).padStart(2, '0')}`;
  };

  // Selection actions
  const handleAnswerSelect = (optionKey: string) => {
    updateExamAnswer(currentQuestion.id, optionKey);
  };

  const handleForceAutoSubmit = async () => {
    isSubmittingRef.current = true;
    if (fsCountdownTimerRef.current) {
      clearInterval(fsCountdownTimerRef.current);
      fsCountdownTimerRef.current = null;
    }
    setIsSubmitLoading(true);
    try {
      const finalResult = await submitExamSession();
      // Leave fullscreen
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(e => console.log(e));
      }
      const isReleased = finalResult?.resultsReleased !== false && finalResult?.score !== null && finalResult?.score !== undefined;
      navigate('/student', { 
        tab: 'dashboard',
        justSubmitted: 'true',
        resultsReleased: isReleased ? 'true' : 'false',
        submittedScore: isReleased ? String(finalResult.score) : '', 
        submittedTotal: isReleased ? String(finalResult.totalPossible) : '',
        submittedExamTitle: activeExam.title,
        submittedExamId: String(activeExam.id)
      });
      if (isReleased) {
        addToast(`Duration expired. Exam submitted! Score: ${finalResult.score}/${finalResult.totalPossible}`, 'info');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const handleManualSubmitClick = () => {
    setIsSubmitConfirmOpen(true);
  };

  const confirmSubmit = async () => {
    setIsSubmitConfirmOpen(false);
    isSubmittingRef.current = true;
    if (fsCountdownTimerRef.current) {
      clearInterval(fsCountdownTimerRef.current);
      fsCountdownTimerRef.current = null;
    }
    setIsSubmitLoading(true);
    try {
      const finalResult = await submitExamSession();
      // Leave fullscreen
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(e => console.log(e));
      }
      const isReleased = finalResult?.resultsReleased !== false && finalResult?.score !== null && finalResult?.score !== undefined;
      navigate('/student', { 
        tab: 'dashboard',
        justSubmitted: 'true',
        resultsReleased: isReleased ? 'true' : 'false',
        submittedScore: isReleased ? String(finalResult.score) : '', 
        submittedTotal: isReleased ? String(finalResult.totalPossible) : '',
        submittedExamTitle: activeExam.title,
        submittedExamId: String(activeExam.id)
      });
      // Only show the green notification at the top right corner if the teacher sets it to release results immediately
      if (isReleased) {
        addToast(`Exam submitted successfully! Score: ${finalResult.score}/${finalResult.totalPossible}`, 'success');
      }
    } catch (e: any) {
      addToast(e.message || 'Submission failed. State cached locally.', 'error');
    } finally {
      setIsSubmitLoading(false);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F8FAFC] select-none overflow-hidden relative">
      
      {/* Top Banner Control Panel */}
      <header className="h-16 bg-white border-b border-slate-200/80 px-8 flex items-center justify-between shrink-0 shadow-sm z-30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#2563EB] rounded-xl flex items-center justify-center text-white font-bold shrink-0">
            CBT
          </div>
          <div>
            <h2 className="font-bold text-sm text-slate-900 tracking-tight leading-tight">{activeExam.title}</h2>
            <p className="text-[10px] text-slate-500 font-bold uppercase mt-0.5">{user?.firstName} {user?.lastName} ({user?.admissionNo || 'Candidate'})</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Section Switcher Tabs for Hybrid Assessment */}
          {isHybrid && (
            <div className="hidden sm:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveSection('obj')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeSection === 'obj'
                    ? 'bg-white text-blue-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen size={13} />
                <span>Section A: Objective ({Object.keys(examAnswers).length}/{activeQuestions.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('theory')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeSection === 'theory'
                    ? 'bg-white text-indigo-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PenTool size={13} />
                <span>Section B: Theory</span>
              </button>
            </div>
          )}

          {/* Official WAT Time Display */}
          <WatClock compact />
          
          {/* Optional fullscreen toggle if exam does not enforce fullscreen lock */}
          {!activeExam.enforceFullScreen && (
            <FullscreenToggle variant="button" />
          )}

          {/* Security alerts indicator */}
          {activeExam.enforceFullScreen && (
            <div className="text-right select-none">
              <p className="text-[9px] uppercase font-bold text-slate-400">Security warnings</p>
              <p className={`text-xs font-mono font-bold ${examViolations > 2 ? 'text-red-600 animate-pulse' : 'text-slate-500'}`}>
                {examViolations} logged violations
              </p>
            </div>
          )}

          {/* Clock Timer */}
          <div className="text-center bg-slate-900 text-white px-5 py-1.5 rounded-2xl border border-slate-800 shadow-inner">
            <p className="text-[8px] uppercase text-slate-400 font-black tracking-wider leading-none">
              Time Remaining{extraTimeSeconds > 0 ? ` (+${Math.round(extraTimeSeconds / 60)}m)` : ''}
            </p>
            <p className={`text-lg font-mono tabular-nums font-black tracking-tight leading-tight mt-0.5 ${examTimeRemaining < 120 ? 'text-red-500 animate-pulse' : 'text-emerald-400'}`}>
              {formatTimer(examTimeRemaining)}
            </p>
          </div>

          <button
            onClick={handleManualSubmitClick}
            disabled={isSubmitLoading || isInvigilatorPaused}
            className="px-6 py-2 bg-[#EF4444] hover:bg-[#DC2626] active:scale-[0.98] cursor-pointer text-white text-xs font-bold rounded-xl shadow-md disabled:bg-red-400 transition-all whitespace-nowrap shrink-0"
          >
            {isSubmitLoading ? 'Saving...' : 'Submit Paper'}
          </button>
        </div>
      </header>

      {/* Invigilator Broadcast Notice Banner */}
      {latestProctorMessage && (
        <div className="bg-blue-50 border-b border-blue-200 px-6 sm:px-8 py-2.5 flex items-center justify-between gap-4 shrink-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Megaphone size={14} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                Invigilator Announcement · {new Date(latestProctorMessage.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
              <p className="text-xs font-semibold text-slate-900 break-words">
                {latestProctorMessage.message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissProctorMessage}
            aria-label="Dismiss announcement"
            className="p-1.5 rounded-lg text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer shrink-0 flex items-center gap-1 text-xs font-bold"
          >
            <X size={14} />
            <span className="hidden sm:inline">Dismiss</span>
          </button>
        </div>
      )}

      {/* Main workspace arena */}
      {activeSection === 'theory' ? (
        <TheoryExamEngine
          exam={activeExam}
          theoryConfig={activeExam.theoryConfig || { totalTheoryMarks: 0, totalQuestionsToAnswer: 1, questions: [] }}
          theoryAnswers={examTheoryAnswers}
          onUpdateTheoryAnswer={updateExamTheoryAnswer}
          onNavigateToObjective={isHybrid ? () => setActiveSection('obj') : undefined}
          isHybrid={isHybrid}
        />
      ) : (
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT WORKSPACE: Question Area */}
        <div className="flex-1 p-8 overflow-y-auto flex flex-col justify-between relative bg-white border-r">
          
          {/* Main Question Body */}
          <div className="max-w-3xl mx-auto w-full pt-4 space-y-6">
            <div className="flex items-center justify-between border-b pb-3">
              <span className="px-3 py-1 bg-slate-100 rounded-xl text-xs font-bold text-slate-500">
                Question {currentIdx + 1} of {activeQuestions.length}
              </span>
              <span className="text-xs text-slate-400 font-bold font-mono">
                Weight: {currentQuestion.marks} Marks
              </span>
            </div>

            {/* Content text */}
            <RichTextDisplay 
              content={currentQuestion.content}
              className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed font-sans"
            />

            {/* Answer types (MCQ options vs TF vs FILL) */}
            <div className="space-y-3 pt-4">
              {currentQuestion.type === 'MULTIPLE_CHOICE' ? (
                currentQuestion.options.map((opt: any) => {
                  const isChecked = selectedAnswer === opt.key;
                  return (
                    <label
                      key={opt.key}
                      onClick={() => handleAnswerSelect(opt.key)}
                      className={`w-full flex items-center p-4 border rounded-xl hover:bg-slate-50 cursor-pointer select-none transition-all ${
                        isChecked 
                          ? 'bg-blue-50/70 border-[#2563EB] ring-1 ring-[#2563EB]' 
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full border flex items-center justify-center font-bold text-xs shrink-0 select-none ${
                        isChecked ? 'bg-[#2563EB] border-[#2563EB] text-white' : 'border-slate-300 bg-slate-50 text-slate-600'
                      }`}>
                        {opt.key}
                      </span>
                      <span className="ml-4 text-xs sm:text-sm text-slate-700 font-semibold">{opt.value}</span>
                    </label>
                  );
                })
              ) : currentQuestion.type === 'TRUE_FALSE' ? (
                <div className="grid grid-cols-2 gap-4">
                  {['TRUE', 'FALSE'].map((opt) => {
                    const isChecked = selectedAnswer === opt;
                    return (
                      <button
                        key={opt}
                        onClick={() => handleAnswerSelect(opt)}
                        type="button"
                        className={`p-5 rounded-2xl border text-sm font-bold tracking-wider transition-all cursor-pointer ${
                          isChecked 
                            ? 'bg-blue-50 border-[#2563EB] text-[#2563EB]' 
                            : 'bg-white hover:bg-slate-50 border-slate-200'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                // Fill in the blanks
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-600 block">Candidate response input:</label>
                  <input
                    type="text"
                    value={selectedAnswer}
                    onChange={(e) => handleAnswerSelect(e.target.value)}
                    placeholder="Type your final calculated solution..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-250 focus:bg-white focus:border-[#2563EB] rounded-xl text-sm font-bold font-mono outline-none transition-all shadow-inner"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Action Footer Navigation */}
          <div className="max-w-3xl mx-auto w-full pt-8 border-t flex justify-between items-center bg-white">
            <button
              onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
              disabled={currentIdx === 0}
              className="px-5 py-2.5 border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-600 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={16} /> Previous Item
            </button>

            <button
              onClick={() => toggleMarkedForReview(currentQuestion.id)}
              className={`px-5 py-2.5 border rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                markedForReview.includes(currentQuestion.id)
                  ? 'bg-amber-100 border-amber-300 text-amber-800'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <Bookmark size={14} fill={markedForReview.includes(currentQuestion.id) ? 'currentColor' : 'none'} />
              {markedForReview.includes(currentQuestion.id) ? 'Reviewed item' : 'Mark for Review'}
            </button>

            {isHybrid && (
              <button
                type="button"
                onClick={() => setActiveSection('theory')}
                className="px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                Go to Section B (Theory) <ChevronRight size={16} />
              </button>
            )}

            <button
              onClick={() => setCurrentIdx(prev => Math.min(activeQuestions.length - 1, prev + 1))}
              disabled={currentIdx === activeQuestions.length - 1}
              className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-bold text-white rounded-xl flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next Item <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* RIGHT PANEL: Question Navigator Grid map */}
        <aside className="w-80 bg-slate-50 border-l border-slate-200 p-6 flex flex-col justify-between shrink-0">
          
          <div className="space-y-6">
            <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Candidate Navigation board</h3>

            {/* Questions buttons Grid Map */}
            <div className="grid grid-cols-5 gap-2 max-h-72 overflow-y-auto pr-1">
              {activeQuestions.map((q, index) => {
                const isSelected = index === currentIdx;
                const isAnswered = !!examAnswers[q.id];
                const isMarked = markedForReview.includes(q.id);

                let btnStyle = 'bg-white border-slate-200 text-slate-600';
                if (isSelected) {
                  btnStyle = 'bg-blue-600 text-white border-blue-600 scale-105 shadow-md';
                } else if (isMarked) {
                  btnStyle = 'bg-amber-100 border-amber-300 text-amber-800 font-bold';
                } else if (isAnswered) {
                  btnStyle = 'bg-emerald-500 border-emerald-500 text-white font-bold';
                }

                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentIdx(index)}
                    className={`h-10 rounded-xl text-xs font-mono font-bold border transition-all cursor-pointer ${btnStyle}`}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>

            {/* Color code indicator legend keys */}
            <div className="grid grid-cols-2 gap-2 text-[10px] font-bold text-slate-500 border-t pt-4 border-slate-200/80">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-emerald-500" /> Answered
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded border bg-white" /> Unanswered
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-amber-100 border border-amber-300" /> Under Review
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-blue-600" /> Selected current
              </div>
            </div>
          </div>

          {/* Floating Utilities helpers strip */}
          <div className="space-y-2 border-t pt-4 border-slate-200/80">
            {activeExam.allowCalculator !== 'none' && (
              <button
                onClick={() => {
                  if (activeExam.allowCalculator === 'normal' || activeExam.allowCalculator === 'scientific') {
                    setCalculatorType(activeExam.allowCalculator);
                  }
                  setCalculatorOpen(!isCalculatorOpen);
                }}
                className={`w-full py-3 border rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  isCalculatorOpen ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <Calculator size={16} /> Open {activeExam.allowCalculator} Calc
              </button>
            )}

            <button
              onClick={() => setScratchpadOpen(!isScratchpadOpen)}
              className={`w-full py-3 border rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                isScratchpadOpen ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <FileText size={16} /> Scratchpad notebook
            </button>
          </div>

        </aside>
      </div>
      )}

      {/* Draggable/Movable components */}
      {isCalculatorOpen && (
        <CalculatorComponent 
          initialType={calculatorType} 
          onClose={() => setCalculatorOpen(false)} 
        />
      )}

      {isScratchpadOpen && (
        <NotepadComponent 
          value={scratchpadText} 
          onChange={setScratchpadText} 
          onClose={() => setScratchpadOpen(false)} 
        />
      )}

      {/* FULLSCREEN EXCLUSIVE BLOCK OVERLAY FOR VIOLATORS WITH 10-SECOND GRACE COUNTDOWN */}
      {activeExam.enforceFullScreen && !isFullscreenActive && !isInvigilatorPaused && (
        <div className="fixed inset-0 z-[99999] bg-slate-950/95 flex flex-col items-center justify-center text-white p-6 backdrop-blur-md select-none">
          <div className="max-w-md w-full text-center space-y-6 bg-slate-900/80 border border-red-500/40 p-8 rounded-3xl shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500 mx-auto">
              <ShieldAlert size={36} className="animate-pulse" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-black uppercase tracking-tight text-white flex items-center justify-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span>
                Security Alert: Fullscreen Exited
              </h2>
              <p className="text-xs text-slate-300 leading-relaxed">
                You have exited mandatory fullscreen view. CBT exam regulations require exclusive fullscreen mode. You must resume fullscreen immediately before the grace timer expires.
              </p>
            </div>

            {/* Countdown Badge */}
            <div className="p-4 bg-red-950/60 border border-red-600/60 rounded-2xl shadow-inner space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-red-300">
                Grace Window Remaining
              </span>
              <div className="text-5xl font-black font-mono text-red-400 tracking-tight animate-pulse">
                00:{String(Math.max(0, fsGraceRemaining)).padStart(2, '0')}
              </div>
              <p className="text-[11px] font-semibold text-red-300">
                {fsGraceRemaining <= 3 
                  ? 'CRITICAL ALERT: Exam cancellation imminent with score 0!' 
                  : 'Failure to resume will permanently cancel the exam and record a score of 0.'}
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 pt-2">
              <button
                type="button"
                onClick={enterFullscreenMode}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] text-xs font-black rounded-xl shadow-lg shadow-blue-500/20 cursor-pointer transition-all uppercase tracking-wider text-white"
              >
                <Monitor size={16} /> Resume Fullscreen Immediately
              </button>
              
              {/* Developer Environment Bypass (for preview in iframe) */}
              {typeof window !== 'undefined' && window.self !== window.top && (
                <button
                  type="button"
                  onClick={() => {
                    setIsFullscreenActive(true);
                    setIsFsGraceActive(false);
                    if (fsCountdownTimerRef.current) {
                      clearInterval(fsCountdownTimerRef.current);
                      fsCountdownTimerRef.current = null;
                    }
                    addToast('Developer Mode: Simulating fullscreen compliance in sandbox iframe.', 'info');
                  }}
                  className="text-[10px] font-bold text-slate-400 hover:text-white underline cursor-pointer pt-1"
                >
                  I am inside AI Studio Iframe (Bypass for testing)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* INITIAL SECTION SELECTION DIALOG FOR HYBRID EXAMS */}
      {isHybrid && !hasSelectedInitialSection && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4 backdrop-blur-md select-none">
          <div className="max-w-md w-full bg-white border border-slate-200 p-6 sm:p-8 rounded-3xl shadow-2xl text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mx-auto">
              <Layers size={28} />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full">
                Hybrid Assessment
              </span>
              <h2 className="text-lg font-bold text-slate-900">Select Starting Section</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                This examination contains both <strong>Objective (Section A)</strong> and <strong>Theory (Section B)</strong> sections. Both sections share the same timer ({activeExam.duration} minutes). You can switch between sections at any time.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveSection('obj');
                  setHasSelectedInitialSection(true);
                }}
                className="p-4 rounded-2xl border-2 border-blue-600/30 hover:border-blue-600 bg-blue-50/50 hover:bg-blue-50 text-left transition-all cursor-pointer flex flex-col justify-between space-y-2 group"
              >
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                  A
                </div>
                <div>
                  <div className="font-bold text-xs text-slate-900 group-hover:text-blue-600">Start with Objective</div>
                  <div className="text-[10px] text-slate-500">{activeQuestions.length} multiple choice items</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveSection('theory');
                  setHasSelectedInitialSection(true);
                }}
                className="p-4 rounded-2xl border-2 border-indigo-600/30 hover:border-indigo-600 bg-indigo-50/50 hover:bg-indigo-50 text-left transition-all cursor-pointer flex flex-col justify-between space-y-2 group"
              >
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                  B
                </div>
                <div>
                  <div className="font-bold text-xs text-slate-900 group-hover:text-indigo-600">Start with Theory</div>
                  <div className="text-[10px] text-slate-500">{activeExam.theoryConfig?.questions?.length || 0} essay/theory items</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIALOG: Manual Submit Confirmation */}
      {isSubmitConfirmOpen && (() => {
        const objectiveAnsweredCount = Object.keys(examAnswers).length;
        const objectiveTotalCount = activeQuestions.length;
        const theoryQuestions = activeExam.theoryConfig?.questions || [];
        const theoryAnsweredCount = theoryQuestions.filter(q => isTheoryQAnswered(q.id)).length;
        const theoryRequiredCount = activeExam.theoryConfig?.totalQuestionsToAnswer || theoryQuestions.length;
        const missingCompulsoryQuestions = theoryQuestions.filter(q => q.isCompulsory && !isTheoryQAnswered(q.id));

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-md w-full p-6 text-center space-y-5">
              <CheckCircle2 size={44} className="text-emerald-500 mx-auto" />
              <div className="space-y-1">
                <h3 className="font-black text-slate-900 text-base">Submit Examination Paper?</h3>
                <p className="text-xs text-slate-500 leading-normal">
                  Please review your section progress before final submission. This action cannot be undone.
                </p>
              </div>

              {/* Assessment Progress Summary */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 text-left text-xs space-y-2">
                {!isTheoryOnly && (
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-600">Section A (Objective):</span>
                    <span className="font-mono font-bold text-slate-900">
                      {objectiveAnsweredCount} / {objectiveTotalCount} Answered
                    </span>
                  </div>
                )}
                {!isObjectiveOnly && (
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-600">Section B (Theory):</span>
                    <span className="font-mono font-bold text-slate-900">
                      {theoryAnsweredCount} / {theoryRequiredCount} Answered
                    </span>
                  </div>
                )}
              </div>

              {/* Missing Compulsory Questions Warning */}
              {missingCompulsoryQuestions.length > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-left text-xs text-amber-900 flex items-start gap-2">
                  <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-bold">Unanswered Compulsory Question(s):</strong>
                    <span>
                      Question {missingCompulsoryQuestions.map(q => q.questionNumber).join(', ')} is marked as compulsory and must be attempted under examination regulations.
                    </span>
                  </div>
                </div>
              )}

              <div className="flex gap-2 justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setIsSubmitConfirmOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-600 rounded-xl cursor-pointer"
                >
                  Return to Paper
                </button>
                <button
                  type="button"
                  onClick={confirmSubmit}
                  disabled={isSubmitLoading}
                  className="flex-1 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-blue-300 text-xs font-bold text-white rounded-xl shadow-md cursor-pointer"
                >
                  {isSubmitLoading ? 'Submitting...' : 'Yes, Submit Final'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Network Instability / Offline Pause Overlay */}
      {isExamNetworkPaused && (
        <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-amber-200 rounded-3xl shadow-2xl max-w-md w-full p-6 text-center space-y-5">
            <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto border border-amber-200">
              <WifiOff size={32} className="text-amber-600 animate-pulse" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-slate-900">Network Interrupted — Exam Paused</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Your examination timer has been <strong className="text-slate-900">paused</strong> to preserve your allotted time. All questions and keystrokes you answered are securely stored.
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-4 text-xs text-amber-900 text-left space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600">Timer Status:</span>
                <span className="font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full text-[10px]">PAUSED (Zero Time Lost)</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600">Database Sync:</span>
                <span className="font-bold text-emerald-700">Protected in Database</span>
              </div>
              <p className="text-[11px] text-slate-500 pt-1 border-t border-amber-200/60">
                Please check your network or Wi-Fi. The exam will automatically resume as soon as the server connection is re-established.
              </p>
            </div>

            <button
              onClick={async () => {
                const connected = await checkExamNetworkConnection();
                if (connected) {
                  addToast('Connection restored! Exam resumed.', 'success');
                } else {
                  addToast('Still unable to reach server. Checking again...', 'warning');
                }
              }}
              className="w-full py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-bold shadow-md cursor-pointer flex items-center justify-center gap-2 transition-all"
            >
              <RefreshCw size={14} className="animate-spin" />
              Check Connection & Resume Exam
            </button>
          </div>
        </div>
      )}

      {/* Invigilator Session Pause Overlay */}
      {isInvigilatorPaused && (
        <div className="fixed inset-0 z-[105] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
          <div className="bg-white border border-amber-200 rounded-3xl shadow-2xl max-w-md w-full p-6 text-center space-y-5">
            <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto border border-amber-200 text-amber-600">
              <PauseCircle size={34} />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-slate-900">Examination Paused by Invigilator</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {invigilatorPauseReason || 'Your exam session has been temporarily paused by the supervisor. Your countdown clock is frozen.'}
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-left space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600">Countdown Clock</span>
                <span className="font-mono tabular-nums font-bold text-amber-700">
                  Frozen at {formatTimer(examTimeRemaining)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-600">Saved Progress</span>
                <span className="font-bold text-emerald-700">Secured in Database</span>
              </div>
              <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-200">
                Please remain seated and follow hall instructions. Your paper will unlock automatically as soon as the invigilator resumes your session.
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
