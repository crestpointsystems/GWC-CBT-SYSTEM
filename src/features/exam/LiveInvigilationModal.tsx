/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Radio, X, RefreshCw, Search, Clock, Megaphone, PauseCircle, PlayCircle,
  Send, ShieldAlert, CheckCircle2, WifiOff, UserMinus, ChevronDown, ChevronUp,
  PlusCircle, AlertTriangle
} from 'lucide-react';
import { ViolationLog } from '../../types';

export interface LiveCandidateRow {
  studentId: string;
  username: string;
  studentName: string;
  admissionNo: string;
  className: string;
  armName: string;
  resultId: string | null;
  liveStatus: 'ACTIVE' | 'PAUSED' | 'DISCONNECTED' | 'SUBMITTED' | 'NOT_STARTED';
  isPaused: boolean;
  pauseReason: string;
  proctorMessage: string;
  proctorMessageAt: string | null;
  answeredCount: number;
  totalQuestions: number;
  timeSpent: number;
  extraTimeSeconds: number;
  timeRemainingSeconds: number;
  violations: number;
  violationLogs: ViolationLog[];
  lastHeartbeatAt: string | null;
  secondsSinceHeartbeat: number | null;
  startedAt: string | null;
  submittedAt: string | null;
  score: number | null;
  totalPossible: number | null;
  isCancelled: boolean;
}

interface LiveMonitorExamMeta {
  id: string;
  title: string;
  subjectName: string;
  className: string;
  armName: string;
  duration: number;
  examType: string;
  totalQuestions: number;
  isApproved: boolean;
  isPublished: boolean;
  isCompleted: boolean;
  enforceFullScreen: boolean;
}

interface LiveMonitorSummary {
  totalEligible: number;
  active: number;
  paused: number;
  disconnected: number;
  submitted: number;
  notStarted: number;
  flaggedCount: number;
}

interface LiveInvigilationModalProps {
  isOpen: boolean;
  onClose: () => void;
  examId: string | null;
  examTitle?: string;
  token: string | null;
  rolePrefix: 'teacher' | 'admin';
  addToast: (message: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

type StatusFilter = 'ALL' | 'ACTIVE' | 'FLAGGED' | 'PAUSED' | 'DISCONNECTED' | 'SUBMITTED' | 'NOT_STARTED';

export default function LiveInvigilationModal({
  isOpen,
  onClose,
  examId,
  examTitle,
  token,
  rolePrefix,
  addToast
}: LiveInvigilationModalProps) {
  const [examMeta, setExamMeta] = useState<LiveMonitorExamMeta | null>(null);
  const [summary, setSummary] = useState<LiveMonitorSummary | null>(null);
  const [candidates, setCandidates] = useState<LiveCandidateRow[]>([]);
  const [serverTime, setServerTime] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters & expandable rows
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedStudentIds, setExpandedStudentIds] = useState<Record<string, boolean>>({});
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  // Action sub-modals (no window.alert/confirm/prompt)
  const [timeDialog, setTimeDialog] = useState<{
    open: boolean;
    applyToAllOngoing: boolean;
    studentId?: string;
    studentName?: string;
    minutes: number;
  }>({ open: false, applyToAllOngoing: false, minutes: 5 });

  const [messageDialog, setMessageDialog] = useState<{
    open: boolean;
    applyToAllOngoing: boolean;
    studentId?: string;
    studentName?: string;
    text: string;
  }>({ open: false, applyToAllOngoing: false, text: '' });

  const [pauseDialog, setPauseDialog] = useState<{
    open: boolean;
    applyToAllOngoing: boolean;
    studentId?: string;
    studentName?: string;
    isPaused: boolean;
    reason: string;
  }>({ open: false, applyToAllOngoing: false, isPaused: true, reason: '' });

  const [forceSubmitDialog, setForceSubmitDialog] = useState<{
    open: boolean;
    applyToAllOngoing: boolean;
    studentId?: string;
    studentName?: string;
  }>({ open: false, applyToAllOngoing: false });

  const fetchLiveMonitor = useCallback(async (silent = false) => {
    if (!examId || !token) return;
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/${rolePrefix}/exams/${examId}/live-monitor`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to load live invigilation monitor.');
        return;
      }
      setExamMeta(data.exam || null);
      setSummary(data.summary || null);
      setCandidates(Array.isArray(data.candidates) ? data.candidates : []);
      setServerTime(data.serverTime || new Date().toISOString());
    } catch {
      setErrorMsg('Network error connecting to live monitor.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [examId, token, rolePrefix]);

  // Initial load & 8-second auto-refresh
  useEffect(() => {
    if (!isOpen || !examId) return;
    setStatusFilter('ALL');
    setSearchQuery('');
    setExpandedStudentIds({});
    fetchLiveMonitor(false);
  }, [isOpen, examId, fetchLiveMonitor]);

  useEffect(() => {
    if (!isOpen || !examId || !autoRefresh) return;
    const interval = setInterval(() => {
      fetchLiveMonitor(true);
    }, 8000);
    return () => clearInterval(interval);
  }, [isOpen, examId, autoRefresh, fetchLiveMonitor]);

  // Smooth 1-second local countdown tick for ACTIVE candidates between 8s polls
  useEffect(() => {
    if (!isOpen) return;
    const timer = setInterval(() => {
      setCandidates(prev =>
        prev.map(c => {
          if (c.liveStatus === 'ACTIVE' && !c.isPaused) {
            return {
              ...c,
              timeRemainingSeconds: Math.max(0, c.timeRemainingSeconds - 1),
              secondsSinceHeartbeat: c.secondsSinceHeartbeat !== null ? c.secondsSinceHeartbeat + 1 : null
            };
          }
          if (c.liveStatus === 'DISCONNECTED' && c.secondsSinceHeartbeat !== null) {
            return {
              ...c,
              secondsSinceHeartbeat: c.secondsSinceHeartbeat + 1
            };
          }
          return c;
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  const ongoingCount = useMemo(() => {
    return candidates.filter(c => c.liveStatus === 'ACTIVE' || c.liveStatus === 'PAUSED' || c.liveStatus === 'DISCONNECTED').length;
  }, [candidates]);

  const pausedCount = useMemo(() => {
    return candidates.filter(c => c.liveStatus === 'PAUSED').length;
  }, [candidates]);

  const filteredCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return candidates.filter(c => {
      if (statusFilter === 'FLAGGED' && c.violations <= 0) return false;
      if (
        statusFilter !== 'ALL' &&
        statusFilter !== 'FLAGGED' &&
        c.liveStatus !== statusFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${c.studentName} ${c.admissionNo} ${c.armName} ${c.username}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [candidates, statusFilter, searchQuery]);

  const executeSupervisorAction = async (
    endpoint: string,
    payload: Record<string, any>,
    onDone?: () => void
  ) => {
    if (!examId || !token) return;
    setIsSubmittingAction(true);
    try {
      const res = await fetch(`/api/${rolePrefix}/exams/${examId}/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        addToast(data.error || 'Action failed.', 'error');
        return;
      }
      addToast(data.message || 'Action applied successfully.', 'success');
      if (onDone) onDone();
      await fetchLiveMonitor(true);
    } catch {
      addToast('Network error sending invigilator command.', 'error');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const formatTimer = (secs: number) => {
    const safe = Math.max(0, Math.floor(secs));
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const rem = safe % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const formatHeartbeatAge = (secs: number | null) => {
    if (secs === null) return '—';
    if (secs < 5) return 'Just now';
    if (secs < 60) return `${secs}s ago`;
    const mins = Math.floor(secs / 60);
    return `${mins}m ${secs % 60}s ago`;
  };

  const toggleExpandLogs = (studentId: string) => {
    setExpandedStudentIds(prev => ({ ...prev, [studentId]: !prev[studentId] }));
  };

  if (!isOpen || !examId) return null;

  return (
    <div className="fixed inset-0 z-[80] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">

        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 uppercase tracking-wider">
              <Radio size={14} className={autoRefresh ? 'animate-pulse' : ''} />
              <span>Live Examination Invigilation</span>
              {serverTime && (
                <span className="text-slate-400 font-normal normal-case font-mono text-[11px]">
                  · Synced {new Date(serverTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-900 truncate mt-0.5">
              {examMeta?.title || examTitle || 'Examination Hall Monitor'}
            </h2>
            {examMeta && (
              <p className="text-xs text-slate-500 mt-0.5">
                {examMeta.subjectName} · {examMeta.className} · {examMeta.armName} · {examMeta.duration} mins · {examMeta.totalQuestions} questions
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAutoRefresh(prev => !prev)}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                autoRefresh
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Radio size={13} />
              <span>{autoRefresh ? 'Auto-Sync: ON (8s)' : 'Auto-Sync: Paused'}</span>
            </button>

            <button
              type="button"
              onClick={() => fetchLiveMonitor(true)}
              disabled={isRefreshing || isLoading}
              className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close live monitor"
              className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition-colors shrink-0"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        {summary && (
          <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                statusFilter === 'ALL' ? 'bg-white border-blue-400 ring-1 ring-blue-400' : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-semibold text-slate-500">Total Roster</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">{summary.totalEligible}</div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('ACTIVE')}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                statusFilter === 'ACTIVE' ? 'bg-emerald-50/70 border-emerald-400 ring-1 ring-emerald-400' : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-semibold text-emerald-700">Active Now</div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-0.5">{summary.active}</div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('PAUSED')}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                statusFilter === 'PAUSED' ? 'bg-amber-50/70 border-amber-400 ring-1 ring-amber-400' : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-semibold text-amber-700">Paused</div>
              <div className="text-xl font-bold font-mono tabular-nums text-amber-700 mt-0.5">{summary.paused}</div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('DISCONNECTED')}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                statusFilter === 'DISCONNECTED' ? 'bg-orange-50/70 border-orange-400 ring-1 ring-orange-400' : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-semibold text-orange-700">Disconnected</div>
              <div className="text-xl font-bold font-mono tabular-nums text-orange-700 mt-0.5">{summary.disconnected}</div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('FLAGGED')}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                statusFilter === 'FLAGGED' ? 'bg-red-50/70 border-red-400 ring-1 ring-red-400' : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-semibold text-red-700">Security Flags</div>
              <div className="text-xl font-bold font-mono tabular-nums text-red-700 mt-0.5">{summary.flaggedCount}</div>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter('SUBMITTED')}
              className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                statusFilter === 'SUBMITTED' ? 'bg-blue-50/70 border-blue-400 ring-1 ring-blue-400' : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-semibold text-slate-600">Submitted / Idle</div>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {summary.submitted} <span className="text-xs font-normal text-slate-400">/ {summary.notStarted}</span>
              </div>
            </button>
          </div>
        )}

        {/* Controls & Room-Wide Bulk Actions Bar */}
        <div className="px-6 py-3 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <div className="relative flex-1 max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search student name or admission no..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-blue-500 outline-none"
              />
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-[11px] font-semibold">
              {(['ALL', 'ACTIVE', 'FLAGGED', 'PAUSED', 'DISCONNECTED', 'SUBMITTED', 'NOT_STARTED'] as StatusFilter[]).map(tab => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                    statusFilter === tab ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'NOT_STARTED' ? 'Not Started' : tab.charAt(0) + tab.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Room-wide Supervisor Commands */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={ongoingCount === 0 || isSubmittingAction}
              onClick={() =>
                setTimeDialog({ open: true, applyToAllOngoing: true, minutes: 5 })
              }
              className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <Clock size={13} />
              <span>+Time All Ongoing</span>
            </button>

            <button
              type="button"
              disabled={ongoingCount === 0 || isSubmittingAction}
              onClick={() =>
                setMessageDialog({ open: true, applyToAllOngoing: true, text: '' })
              }
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <Megaphone size={13} />
              <span>Broadcast Notice</span>
            </button>

            {pausedCount > 0 && pausedCount === ongoingCount ? (
              <button
                type="button"
                disabled={ongoingCount === 0 || isSubmittingAction}
                onClick={() =>
                  executeSupervisorAction('pause-session', { applyToAllOngoing: true, isPaused: false })
                }
                className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <PlayCircle size={13} />
                <span>Resume All</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={ongoingCount === 0 || isSubmittingAction}
                onClick={() =>
                  setPauseDialog({
                    open: true,
                    applyToAllOngoing: true,
                    isPaused: true,
                    reason: 'Hall paused temporarily by examination invigilator.'
                  })
                }
                className="px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                <PauseCircle size={13} />
                <span>Pause Room</span>
              </button>
            )}

            <button
              type="button"
              disabled={ongoingCount === 0 || isSubmittingAction}
              onClick={() =>
                setForceSubmitDialog({ open: true, applyToAllOngoing: true })
              }
              className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <Send size={13} />
              <span>Force-Submit All ({ongoingCount})</span>
            </button>
          </div>
        </div>

        {/* Candidate Roster Table */}
        <div className="flex-1 overflow-y-auto bg-white">
          {isLoading ? (
            <div className="py-20 text-center text-xs font-semibold text-slate-500">
              Loading live examination telemetry...
            </div>
          ) : errorMsg ? (
            <div className="py-16 px-6 text-center space-y-3">
              <AlertTriangle size={32} className="text-red-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">{errorMsg}</p>
              <button
                type="button"
                onClick={() => fetchLiveMonitor(false)}
                className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : filteredCandidates.length === 0 ? (
            <div className="py-16 px-6 text-center text-xs text-slate-500">
              No candidates match your current filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                  <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Candidate</th>
                    <th className="py-3 px-4">Live Status</th>
                    <th className="py-3 px-4">Progress</th>
                    <th className="py-3 px-4">Time Left</th>
                    <th className="py-3 px-4">Security Flags</th>
                    <th className="py-3 px-4 text-right">Supervisor Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredCandidates.map(cand => {
                    const isOngoing =
                      cand.liveStatus === 'ACTIVE' ||
                      cand.liveStatus === 'PAUSED' ||
                      cand.liveStatus === 'DISCONNECTED';
                    const pct =
                      cand.totalQuestions > 0
                        ? Math.min(100, Math.round((cand.answeredCount / cand.totalQuestions) * 100))
                        : 0;
                    const isExpanded = Boolean(expandedStudentIds[cand.studentId]);

                    return (
                      <React.Fragment key={`${cand.studentId}-${cand.resultId || 'idle'}`}>
                        <tr className="hover:bg-slate-50/70 transition-colors">
                          {/* Candidate */}
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">{cand.studentName}</div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {cand.admissionNo || cand.username || 'Candidate'}
                              {cand.armName ? ` · ${cand.armName}` : ''}
                            </div>
                          </td>

                          {/* Live Status + Heartbeat Age */}
                          <td className="py-3 px-4">
                            {cand.liveStatus === 'ACTIVE' && (
                              <div>
                                <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                                  <Radio size={13} />
                                  <span>Active</span>
                                </div>
                                <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                                  Ping {formatHeartbeatAge(cand.secondsSinceHeartbeat)}
                                </div>
                              </div>
                            )}
                            {cand.liveStatus === 'PAUSED' && (
                              <div>
                                <div className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                                  <PauseCircle size={13} />
                                  <span>Paused</span>
                                </div>
                                <div className="text-[11px] text-slate-400 truncate max-w-[160px]" title={cand.pauseReason}>
                                  {cand.pauseReason || 'Frozen by invigilator'}
                                </div>
                              </div>
                            )}
                            {cand.liveStatus === 'DISCONNECTED' && (
                              <div>
                                <div className="inline-flex items-center gap-1.5 font-semibold text-orange-700">
                                  <WifiOff size={13} />
                                  <span>Disconnected</span>
                                </div>
                                <div className="text-[11px] text-orange-600 font-mono tabular-nums">
                                  Last ping {formatHeartbeatAge(cand.secondsSinceHeartbeat)}
                                </div>
                              </div>
                            )}
                            {cand.liveStatus === 'SUBMITTED' && (
                              <div>
                                <div className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
                                  <CheckCircle2 size={13} />
                                  <span>{cand.isCancelled ? 'Cancelled' : 'Submitted'}</span>
                                </div>
                                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                                  {cand.score !== null && cand.totalPossible !== null
                                    ? `Score: ${cand.score}/${cand.totalPossible}`
                                    : cand.submittedAt
                                    ? new Date(cand.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                    : ''}
                                </div>
                              </div>
                            )}
                            {cand.liveStatus === 'NOT_STARTED' && (
                              <div className="inline-flex items-center gap-1.5 font-medium text-slate-400">
                                <UserMinus size={13} />
                                <span>Not Started</span>
                              </div>
                            )}
                          </td>

                          {/* Question Progress */}
                          <td className="py-3 px-4">
                            {cand.liveStatus === 'NOT_STARTED' ? (
                              <span className="text-slate-400 font-mono">—</span>
                            ) : (
                              <div className="w-32 space-y-1">
                                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                                  <span className="font-semibold text-slate-800">
                                    {cand.answeredCount}/{cand.totalQuestions}
                                  </span>
                                  <span className="text-slate-400">{pct}%</span>
                                </div>
                                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-blue-600 transition-all"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            )}
                          </td>

                          {/* Time Remaining */}
                          <td className="py-3 px-4 font-mono tabular-nums">
                            {cand.liveStatus === 'NOT_STARTED' ? (
                              <span className="text-slate-400">—</span>
                            ) : (
                              <div>
                                <span
                                  className={`font-bold ${
                                    cand.liveStatus === 'SUBMITTED'
                                      ? 'text-slate-500'
                                      : cand.timeRemainingSeconds < 120
                                      ? 'text-red-600'
                                      : 'text-slate-900'
                                  }`}
                                >
                                  {cand.liveStatus === 'SUBMITTED'
                                    ? formatTimer(cand.timeSpent) + ' spent'
                                    : formatTimer(cand.timeRemainingSeconds)}
                                </span>
                                {cand.extraTimeSeconds > 0 && (
                                  <div className="text-[10px] text-blue-600 font-semibold">
                                    +{Math.round(cand.extraTimeSeconds / 60)}m extra granted
                                  </div>
                                )}
                              </div>
                            )}
                          </td>

                          {/* Security Flags */}
                          <td className="py-3 px-4">
                            {cand.violations > 0 ? (
                              <button
                                type="button"
                                onClick={() => toggleExpandLogs(cand.studentId)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-700 font-semibold text-xs hover:bg-red-100 cursor-pointer whitespace-nowrap"
                              >
                                <ShieldAlert size={13} />
                                <span className="font-mono tabular-nums">{cand.violations}</span>
                                <span>Flag{cand.violations > 1 ? 's' : ''}</span>
                                {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                              </button>
                            ) : (
                              <span className="text-slate-400 font-mono tabular-nums">0</span>
                            )}
                          </td>

                          {/* Row Actions */}
                          <td className="py-3 px-4 text-right">
                            {isOngoing ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={isSubmittingAction}
                                  onClick={() =>
                                    setTimeDialog({
                                      open: true,
                                      applyToAllOngoing: false,
                                      studentId: cand.studentId,
                                      studentName: cand.studentName,
                                      minutes: 5
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 text-slate-700 font-semibold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                                  title="Grant extra time"
                                >
                                  <PlusCircle size={12} />
                                  <span>+Time</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={isSubmittingAction}
                                  onClick={() =>
                                    setMessageDialog({
                                      open: true,
                                      applyToAllOngoing: false,
                                      studentId: cand.studentId,
                                      studentName: cand.studentName,
                                      text: ''
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                                  title="Send live proctor message"
                                >
                                  <Megaphone size={12} />
                                  <span>Msg</span>
                                </button>

                                {cand.isPaused ? (
                                  <button
                                    type="button"
                                    disabled={isSubmittingAction}
                                    onClick={() =>
                                      executeSupervisorAction('pause-session', {
                                        studentId: cand.studentId,
                                        applyToAllOngoing: false,
                                        isPaused: false
                                      })
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                                  >
                                    <PlayCircle size={12} />
                                    <span>Resume</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isSubmittingAction}
                                    onClick={() =>
                                      setPauseDialog({
                                        open: true,
                                        applyToAllOngoing: false,
                                        studentId: cand.studentId,
                                        studentName: cand.studentName,
                                        isPaused: true,
                                        reason: 'Please speak with the examination invigilator.'
                                      })
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                                  >
                                    <PauseCircle size={12} />
                                    <span>Pause</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  disabled={isSubmittingAction}
                                  onClick={() =>
                                    setForceSubmitDialog({
                                      open: true,
                                      applyToAllOngoing: false,
                                      studentId: cand.studentId,
                                      studentName: cand.studentName
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  <Send size={12} />
                                  <span>Force Submit</span>
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                {cand.liveStatus === 'SUBMITTED' ? 'Completed' : 'Awaiting entry'}
                              </span>
                            )}
                          </td>
                        </tr>

                        {/* Expandable Security Violation Audit Trail */}
                        {isExpanded && cand.violations > 0 && (
                          <tr className="bg-red-50/40">
                            <td colSpan={6} className="px-6 py-3 border-b border-red-100">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-red-800 mb-2">
                                Recorded Malpractice / Security Events ({cand.violationLogs.length})
                              </div>
                              {cand.violationLogs.length === 0 ? (
                                <p className="text-xs text-slate-600">
                                  {cand.violations} security warning(s) counted without detailed event entries.
                                </p>
                              ) : (
                                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                                  {cand.violationLogs.map((log, i) => (
                                    <div
                                      key={`${log.timestamp}-${i}`}
                                      className="flex flex-wrap items-center justify-between gap-2 bg-white border border-red-100 rounded-lg px-3 py-1.5 text-xs"
                                    >
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono font-bold text-red-700">{log.type}</span>
                                        <span className="text-slate-700">{log.explanation}</span>
                                      </div>
                                      <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Sub-dialog: Grant Extra Time */}
      {timeDialog.open && (
        <div className="fixed inset-0 z-[90] bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-sm w-full p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              {timeDialog.applyToAllOngoing
                ? `Grant Extra Time to All Ongoing (${ongoingCount})`
                : `Grant Extra Time · ${timeDialog.studentName}`}
            </h3>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600 block">Quick Presets (Minutes)</label>
              <div className="grid grid-cols-4 gap-2">
                {[5, 10, 15, 30].map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setTimeDialog(prev => ({ ...prev, minutes: m }))}
                    className={`py-2 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                      timeDialog.minutes === m
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    +{m}m
                  </button>
                ))}
              </div>
              <label className="text-xs font-semibold text-slate-600 block pt-1">Or Enter Custom Minutes (-60 to 180)</label>
              <input
                type="number"
                min={-60}
                max={180}
                value={timeDialog.minutes}
                onChange={e => setTimeDialog(prev => ({ ...prev, minutes: Number(e.target.value) }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTimeDialog(prev => ({ ...prev, open: false }))}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingAction || !timeDialog.minutes}
                onClick={() =>
                  executeSupervisorAction(
                    'grant-time',
                    {
                      studentId: timeDialog.studentId,
                      applyToAllOngoing: timeDialog.applyToAllOngoing,
                      extraMinutes: timeDialog.minutes
                    },
                    () => setTimeDialog(prev => ({ ...prev, open: false }))
                  )
                }
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isSubmittingAction ? 'Applying...' : 'Apply Extra Time'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-dialog: Send Proctor Message */}
      {messageDialog.open && (
        <div className="fixed inset-0 z-[90] bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              {messageDialog.applyToAllOngoing
                ? `Broadcast Notice to All Ongoing Candidates (${ongoingCount})`
                : `Send Direct Proctor Notice · ${messageDialog.studentName}`}
            </h3>
            <div className="space-y-2">
              <textarea
                rows={3}
                maxLength={500}
                value={messageDialog.text}
                onChange={e => setMessageDialog(prev => ({ ...prev, text: e.target.value }))}
                placeholder="e.g. You have 5 minutes left. Ignore typo in Question 4; option B is accepted."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-blue-500 resize-none"
              />
              <div className="text-[11px] text-slate-400 text-right font-mono">
                {messageDialog.text.length}/500
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMessageDialog(prev => ({ ...prev, open: false }))}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingAction || !messageDialog.text.trim()}
                onClick={() =>
                  executeSupervisorAction(
                    'proctor-message',
                    {
                      studentId: messageDialog.studentId,
                      applyToAllOngoing: messageDialog.applyToAllOngoing,
                      message: messageDialog.text.trim()
                    },
                    () => setMessageDialog(prev => ({ ...prev, open: false, text: '' }))
                  )
                }
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isSubmittingAction ? 'Sending...' : 'Send Live Message'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-dialog: Pause Session */}
      {pauseDialog.open && (
        <div className="fixed inset-0 z-[90] bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              {pauseDialog.applyToAllOngoing
                ? `Pause All Ongoing Sessions (${ongoingCount})`
                : `Pause Candidate Session · ${pauseDialog.studentName}`}
            </h3>
            <p className="text-xs text-slate-600">
              Pausing freezes the candidate's countdown timer and locks their paper until you click Resume.
            </p>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 block">Reason Shown to Candidate</label>
              <input
                type="text"
                value={pauseDialog.reason}
                onChange={e => setPauseDialog(prev => ({ ...prev, reason: e.target.value }))}
                placeholder="Reason for temporary pause..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPauseDialog(prev => ({ ...prev, open: false }))}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingAction}
                onClick={() =>
                  executeSupervisorAction(
                    'pause-session',
                    {
                      studentId: pauseDialog.studentId,
                      applyToAllOngoing: pauseDialog.applyToAllOngoing,
                      isPaused: true,
                      reason: pauseDialog.reason.trim()
                    },
                    () => setPauseDialog(prev => ({ ...prev, open: false }))
                  )
                }
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isSubmittingAction ? 'Pausing...' : 'Confirm Pause'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-dialog: Force-Submit Confirmation */}
      {forceSubmitDialog.open && (
        <div className="fixed inset-0 z-[90] bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle size={18} />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  {forceSubmitDialog.applyToAllOngoing
                    ? `Force-Submit All Ongoing Sessions (${ongoingCount})?`
                    : `Force-Submit Paper · ${forceSubmitDialog.studentName}?`}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  All saved objective and theory answers will be graded immediately and the examination session will close cleanly. This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setForceSubmitDialog(prev => ({ ...prev, open: false }))}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingAction}
                onClick={() =>
                  executeSupervisorAction(
                    'force-submit',
                    {
                      studentId: forceSubmitDialog.studentId,
                      applyToAllOngoing: forceSubmitDialog.applyToAllOngoing
                    },
                    () => setForceSubmitDialog(prev => ({ ...prev, open: false }))
                  )
                }
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isSubmittingAction ? 'Submitting...' : 'Yes, Force Submit & Grade'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
