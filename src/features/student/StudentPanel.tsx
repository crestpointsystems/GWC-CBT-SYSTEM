/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useApp } from '../../store';
import { 
  BookOpen, Calendar, Clock, Trophy, FileText, Play, CheckCircle, 
  ShieldAlert, Award, Printer, X, CheckCircle2, GraduationCap, Lock,
  MessageSquare, MessageCircle, Send, Plus, Sparkles, HelpCircle, RefreshCw,
  ChevronRight, User, UserCheck, Users
} from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import AnswerReviewModal from './AnswerReviewModal';
import { CbtRichTextEditor } from '../../components/common/CbtRichTextEditor';
import RichTextDisplay from '../../components/common/RichTextDisplay';
import MockPracticeExams from './MockPracticeExams';
import StudyGroupsChat from './StudyGroupsChat';

export default function StudentPanel() {
  const { 
    token, user, startExamSession, addToast, schoolSettings, 
    activeTab, setActiveTab, currentParams 
  } = useApp();

  // Synchronize tab only when currentParams.tab is explicitly provided by external navigation
  useEffect(() => {
    const studentTabs = ['dashboard', 'results', 'inquiries', 'mock_exams', 'study_groups'];
    if (currentParams.tab && studentTabs.includes(currentParams.tab)) {
      if (activeTab !== currentParams.tab) {
        setActiveTab(currentParams.tab);
      }
    } else if (!studentTabs.includes(activeTab)) {
      setActiveTab('dashboard');
    }
  }, [currentParams.tab]);
  
  const [availableExams, setAvailableExams] = useState<any[]>([]);
  const [completedResults, setCompletedResults] = useState<any[]>([]);
  const [isExamLoading, setIsExamLoading] = useState(false);

  // Inquiries State
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [isLoadingInquiries, setIsLoadingInquiries] = useState(false);
  const [selectedInquiry, setSelectedInquiry] = useState<any | null>(null);
  const [inquiryFilter, setInquiryFilter] = useState<'all' | 'pending' | 'answered'>('all');
  const [isAskModalOpen, setIsAskModalOpen] = useState(false);
  const [isSubmittingInquiry, setIsSubmittingInquiry] = useState(false);
  const [offeredSubjects, setOfferedSubjects] = useState<Array<{
    subjectId: string;
    subjectName: string;
    subjectCode?: string;
    assignedTeacherId: string;
    assignedTeacherName: string;
  }>>([]);
  const [isLoadingOfferedSubjects, setIsLoadingOfferedSubjects] = useState(false);
  const [studyGroupsList, setStudyGroupsList] = useState<any[]>([]);
  const [newInquiryForm, setNewInquiryForm] = useState({
    title: '',
    subjectId: '',
    subjectName: '',
    topic: '',
    questionContent: '',
    examId: '',
    examTitle: '',
    questionIndex: undefined as number | undefined
  });

  // Instructions modal
  const [selectedExam, setSelectedExam] = useState<any | null>(null);
  const [passcode, setPasscode] = useState('');

  // Result slip modal
  const [viewingResultSlip, setViewingResultSlip] = useState<any | null>(null);

  // Answers review modal
  const [reviewResult, setReviewResult] = useState<any | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // Post-submission celebration banner
  const [submissionBanner, setSubmissionBanner] = useState<{
    examTitle: string;
    score: string;
    total: string;
    examId?: string;
    resultsReleased: boolean;
  } | null>(null);

  // Unread study groups messages badge count
  const [unreadGroupsCount, setUnreadGroupsCount] = useState(0);

  const fetchUnreadGroupsSummary = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/study-groups/unread-summary', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUnreadGroupsCount(data.totalUnread || 0);
      }
    } catch {
      // benign
    }
  };

  useEffect(() => {
    fetchUnreadGroupsSummary();
    const interval = setInterval(fetchUnreadGroupsSummary, 12000);
    return () => clearInterval(interval);
  }, [token, activeTab]);

  useEffect(() => {
    if (currentParams.justSubmitted === 'true' || currentParams.submittedExamId) {
      setSubmissionBanner({
        examTitle: currentParams.submittedExamTitle || 'Examination Paper',
        score: currentParams.submittedScore || '',
        total: currentParams.submittedTotal || '',
        examId: currentParams.submittedExamId,
        resultsReleased: currentParams.resultsReleased !== 'false'
      });
      fetchStudentDashboardData();
    }
  }, [currentParams.justSubmitted, currentParams.submittedExamId, currentParams.submittedScore, currentParams.submittedTotal, currentParams.resultsReleased]);

  const fetchStudentDashboardData = async () => {
    setIsExamLoading(true);
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [examsRes, resultsRes] = await Promise.all([
        fetch('/api/student/exams', { headers }),
        fetch('/api/student/results', { headers })
      ]);

      if (examsRes.ok) setAvailableExams(await examsRes.json());
      if (resultsRes.ok) setCompletedResults(await resultsRes.json());
    } catch (e) {
      addToast('Error synchronizing dashboard', 'error');
    } finally {
      setIsExamLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchStudentDashboardData();
    }
  }, [token, activeTab]);

  const handleStartExamClick = (exam: any) => {
    setSelectedExam(exam);
    setPasscode('');
  };

  const handleBeginTesting = async () => {
    if (!selectedExam) return;
    const examId = selectedExam.id;

    // Check if tokens have been generated for this exam
    const hasTokensGenerated = selectedExam.tokens && selectedExam.tokens.length > 0;
    if (!hasTokensGenerated) {
      addToast('You cannot take this exam without a token. Please tell the School Administrator to generate tokens and give one to you.', 'error');
      return;
    }

    if (!passcode.trim()) {
      addToast('Please enter your candidate entrance passcode to start.', 'warning');
      return;
    }

    const currentPasscode = passcode;
    setSelectedExam(null);
    setPasscode('');
    await startExamSession(examId, currentPasscode);
  };

  const handleOpenResultSlip = (result: any, exam?: any) => {
    setViewingResultSlip({
      ...result,
      examDetails: exam || availableExams.find(e => String(e.id).trim().toLowerCase() === String(result.examId).trim().toLowerCase())
    });
  };

  const fetchInquiries = async () => {
    if (!token) return;
    try {
      setIsLoadingInquiries(true);
      const res = await fetch('/api/student/inquiries', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setInquiries(data);
        if (data.length > 0 && !selectedInquiry) {
          setSelectedInquiry(data[0]);
        }
      }
    } catch (e) {
      console.error('Failed to fetch student inquiries', e);
    } finally {
      setIsLoadingInquiries(false);
    }
  };

  const fetchOfferedSubjects = async () => {
    if (!token) return;
    try {
      setIsLoadingOfferedSubjects(true);
      const res = await fetch('/api/student/offered-subjects', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setOfferedSubjects(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error('Failed to fetch student offered subjects', e);
    } finally {
      setIsLoadingOfferedSubjects(false);
    }
  };

  const fetchStudyGroups = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/study-groups', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setStudyGroupsList(data);
      }
    } catch (e) {
      console.error('Failed to fetch study groups', e);
    }
  };

  useEffect(() => {
    if (activeTab === 'inquiries' || activeTab === 'mock_exams' || activeTab === 'study_groups') {
      fetchOfferedSubjects();
      if (activeTab === 'inquiries') fetchInquiries();
      if (activeTab === 'mock_exams' || activeTab === 'study_groups') fetchStudyGroups();
    }
  }, [activeTab, token]);

  const handleAskQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInquiryForm.subjectId) {
      addToast('Please select an offered subject from the list.', 'error');
      return;
    }
    if (!newInquiryForm.title.trim() || !newInquiryForm.questionContent.trim()) {
      addToast('Please enter both a title and your question content.', 'error');
      return;
    }

    try {
      setIsSubmittingInquiry(true);
      const res = await fetch('/api/student/inquiries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          subjectId: newInquiryForm.subjectId,
          title: newInquiryForm.title.trim(),
          questionContent: newInquiryForm.questionContent.trim(),
          topic: newInquiryForm.topic.trim(),
          examId: newInquiryForm.examId || undefined,
          examTitle: newInquiryForm.examTitle || undefined,
          questionIndex: newInquiryForm.questionIndex
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to submit question');
      }

      const created = await res.json();
      addToast(`Your question has been sent to ${created.assignedTeacherName || 'your teacher'}!`, 'success');
      setInquiries(prev => [created, ...prev]);
      setSelectedInquiry(created);
      setIsAskModalOpen(false);
      setNewInquiryForm({ 
        title: '', 
        subjectId: '', 
        subjectName: '', 
        topic: '', 
        questionContent: '',
        examId: '',
        examTitle: '',
        questionIndex: undefined
      });
    } catch (err: any) {
      addToast(err.message || 'Error submitting question.', 'error');
    } finally {
      setIsSubmittingInquiry(false);
    }
  };

  const handleReviewAskQuestion = (prefill: { 
    title: string; 
    questionText: string; 
    subjectId?: string;
    subjectName: string; 
    examId?: string;
    examTitle?: string;
    questionIndex?: number;
    topic?: string;
  }) => {
    fetchOfferedSubjects();
    let matchedSubjectId = prefill.subjectId || '';
    if (!matchedSubjectId && offeredSubjects.length > 0) {
      const match = offeredSubjects.find(s => 
        s.subjectName.toLowerCase() === prefill.subjectName.toLowerCase() ||
        s.subjectId.toLowerCase() === (prefill.subjectId || '').toLowerCase()
      );
      if (match) matchedSubjectId = match.subjectId;
    }

    setNewInquiryForm({
      title: prefill.title,
      subjectId: matchedSubjectId,
      subjectName: prefill.subjectName,
      topic: prefill.topic || '',
      questionContent: prefill.questionText,
      examId: prefill.examId || '',
      examTitle: prefill.examTitle || '',
      questionIndex: prefill.questionIndex
    });
    setIsAskModalOpen(true);
    setActiveTab('inquiries');
  };

  const sidebarItems = [
    { id: 'dashboard', label: 'Student Portal', icon: <BookOpen /> },
    { id: 'results', label: 'My Scores Ledger', icon: <Trophy /> },
    { id: 'inquiries', label: 'Ask Questions & Help', icon: <MessageSquare /> },
    { id: 'mock_exams', label: 'AI Mock CBT Exams', icon: <Sparkles /> },
    { id: 'study_groups', label: 'Class Study Groups', icon: <Users />, badge: unreadGroupsCount }
  ];

  return (
    <DashboardLayout sidebarItems={sidebarItems} activeTab={activeTab} onTabChange={setActiveTab}>
      
      {/* Post-submission Notification Banner */}
      {submissionBanner && (
        <div className={`mx-8 mt-6 border rounded-2xl p-5 shadow-xs flex items-center justify-between flex-wrap gap-4 no-print animate-in fade-in duration-300 ${
          submissionBanner.resultsReleased ? 'bg-emerald-50 border-emerald-200' : 'bg-blue-50 border-blue-200'
        }`}>
          <div className="flex items-center gap-3.5">
            <div className={`w-11 h-11 text-white rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
              submissionBanner.resultsReleased ? 'bg-emerald-500' : 'bg-[#2563EB]'
            }`}>
              <CheckCircle2 size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                  submissionBanner.resultsReleased 
                    ? 'bg-emerald-100 text-emerald-800' 
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  Submission Recorded
                </span>
                <span className={`text-xs font-medium ${
                  submissionBanner.resultsReleased ? 'text-emerald-700' : 'text-blue-700'
                }`}>
                  {new Date().toLocaleTimeString()}
                </span>
              </div>
              <h3 className={`text-sm font-bold mt-0.5 ${
                submissionBanner.resultsReleased ? 'text-emerald-950' : 'text-blue-950'
              }`}>
                {submissionBanner.examTitle} — Exam Successfully Submitted!
              </h3>
              {submissionBanner.resultsReleased && submissionBanner.score ? (
                <p className="text-xs text-emerald-800 font-medium mt-0.5">
                  Your score of <b className="text-emerald-950 font-bold">{submissionBanner.score} / {submissionBanner.total}</b> ({submissionBanner.total && Number(submissionBanner.total) > 0 ? Math.round((Number(submissionBanner.score) / Number(submissionBanner.total)) * 100) : 0}%) has been locked in the school grade ledger.
                </p>
              ) : (
                <p className="text-xs text-blue-800 font-medium mt-0.5">
                  Your answers have been securely submitted and your attempt is locked. Results are currently on administrative hold and will be visible once released by your subject teacher.
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {submissionBanner.resultsReleased && submissionBanner.score && (
              <button
                onClick={() => {
                  const res = completedResults.find(r => String(r.examId).trim().toLowerCase() === String(submissionBanner.examId).trim().toLowerCase()) || {
                    examTitle: submissionBanner.examTitle,
                    subjectName: 'General Subject',
                    score: Number(submissionBanner.score),
                    totalPossible: Number(submissionBanner.total),
                    submittedAt: new Date().toISOString(),
                    violations: 0,
                    isPassed: (Number(submissionBanner.score) / (Number(submissionBanner.total) || 1)) >= 0.5,
                    resultsReleased: true
                  };
                  handleOpenResultSlip(res);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
              >
                <Printer size={14} /> View & Print Result Slip
              </button>
            )}
            {submissionBanner.resultsReleased && (
              (() => {
                const res = completedResults.find(r => String(r.examId).trim().toLowerCase() === String(submissionBanner.examId).trim().toLowerCase());
                const isReviewAllowed = res ? res.allowReview : false;
                const isExamPendingCompletion = res?.releaseResultsImmediately && !res?.isCompleted && !res?.resultsReleased;

                if (isExamPendingCompletion) {
                  return (
                    <span 
                      className="px-3.5 py-2 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 select-none"
                      title="Answer review is held until the School Administrator marks this examination as Completed & Closed."
                    >
                      <Lock size={13} /> Review Locked Until Admin Closes Exam
                    </span>
                  );
                }

                if (isReviewAllowed && res) {
                  return (
                    <button
                      onClick={() => {
                        setReviewResult(res);
                        setIsReviewModalOpen(true);
                      }}
                      className="px-4 py-2 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                    >
                      <CheckCircle2 size={14} /> Review Answers Now
                    </button>
                  );
                }
                return null;
              })()
            )}
            <button
              onClick={() => setSubmissionBanner(null)}
              className={`p-2 rounded-xl cursor-pointer transition-colors ${
                submissionBanner.resultsReleased 
                  ? 'text-emerald-700 hover:bg-emerald-100' 
                  : 'text-blue-700 hover:bg-blue-100'
              }`}
              title="Dismiss notification"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Tab: STUDENT PORTAL (Dashboard & Available Exams) */}
      {activeTab === 'dashboard' && (
        <div className="p-8 space-y-8 max-w-5xl no-print">
          
          {/* Welcome Card */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-500 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden select-none flex items-center justify-between gap-4">
            <div className="relative z-10 space-y-2 max-w-xl">
              <span className="text-[10px] font-bold uppercase tracking-widest bg-blue-700 px-2.5 py-1 rounded-full border border-blue-400/30">
                {schoolSettings?.currentSession || '2025/2026'} Academic Session
              </span>
              <h2 className="text-2xl font-black">Good day, {user?.firstName} {user?.lastName}!</h2>
              <p className="text-xs text-blue-100 font-medium">
                Make sure you check exam instructions and stay connected to the local Wi-Fi router throughout your paper testing.
              </p>
            </div>
            {schoolSettings?.schoolLogo && (
              <img 
                src={schoolSettings.schoolLogo} 
                alt="School Logo" 
                className="w-16 h-16 object-contain rounded-2xl bg-white p-1 border border-white/20 shadow-md shrink-0 relative z-10" 
                referrerPolicy="no-referrer"
              />
            )}
            {/* Background design elements */}
            <div className="absolute right-0 bottom-0 top-0 w-1/3 bg-white/5 skew-x-12 transform origin-bottom-right" />
          </div>

          {/* Core Dashboard lists */}
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Clock size={16} className="text-[#2563EB]" /> Available Examinations Paper
            </h3>

            {isExamLoading ? (
              <div className="p-8 text-center text-xs text-slate-400 font-medium">Contacting center testing server...</div>
            ) : availableExams.length === 0 ? (
              <div className="p-8 text-center bg-white border border-slate-200 rounded-2xl text-slate-400 text-xs font-semibold select-none">
                No examination papers are published for your class room registry currently.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {availableExams.map((exam) => {
                  // Find matching result record if completed
                  const myResult = completedResults.find(r => 
                    String(r.examId).trim().toLowerCase() === String(exam.id).trim().toLowerCase()
                  );

                  const isAttempted = Boolean(
                    exam.status === 'submitted' || 
                    exam.hasTaken || 
                    exam.isAttempted || 
                    (myResult && (myResult.status === 'submitted' || myResult.status === 'completed'))
                  );
                  const isOngoing = !isAttempted && exam.status === 'ongoing';
                  const isPendingApproval = !exam.isApproved;

                  // Result release logic: check candidate level flag, exam level flag, then exam settings
                  const isResultsReleased = (() => {
                    if (myResult?.isCancelled) return true;
                    if (myResult && myResult.resultsReleased === false) return false;
                    if (exam.resultsReleased === false) return false;
                    if (myResult && myResult.resultsReleased === true) return true;
                    if (exam.resultsReleased === true) return true;
                    return Boolean(exam.releaseResultsImmediately);
                  })();

                  return (
                    <div key={exam.id} className={`border rounded-2xl p-5 shadow-sm flex flex-col justify-between transition-all ${
                      isAttempted ? 'bg-slate-50/70 border-slate-250' : 'bg-white border-slate-200'
                    }`}>
                      <div>
                        <div className="flex justify-between items-start">
                          <span className="px-2 py-0.5 bg-blue-50 border border-blue-100 text-[#2563EB] font-bold text-[9px] uppercase tracking-wider rounded">
                            {exam.subjectName}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                            isAttempted ? 'bg-slate-200 text-slate-800 border border-slate-300' :
                            isOngoing ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                            isPendingApproval ? 'bg-amber-50/50 text-amber-700 border border-amber-100 animate-pulse' :
                            'bg-blue-50 text-blue-600 border border-blue-100'
                          }`}>
                            {isAttempted ? 'Attempted • Locked' : isOngoing ? 'Ongoing' : isPendingApproval ? 'Pending Approval' : 'Available'}
                          </span>
                        </div>

                        <h4 className="font-bold text-slate-900 text-sm mt-3 leading-snug">{exam.title}</h4>
                        <div className="text-[11px] text-slate-500 font-medium mt-2 space-y-1">
                          <p>Questions count: <b>{exam.questionIds?.length || 0} items</b></p>
                          <p>Testing duration: <b>{exam.duration} minutes</b></p>

                          {isAttempted ? (
                            <div className="mt-3 pt-2.5 border-t border-slate-200/80 space-y-2">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                                <Lock size={13} className="text-slate-500" />
                                <span>Examination Completed & Locked</span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-snug">
                                Candidate attempt is finalized. Re-taking this paper is strictly prohibited unless authorized by school administration.
                              </p>

                              {isResultsReleased && (myResult || exam.score !== null && exam.score !== undefined) ? (
                                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                                  <div>
                                    <span className="text-[9px] font-bold text-emerald-800 uppercase tracking-wider block">Official Score</span>
                                    <span className="text-sm font-black text-emerald-950">
                                      {myResult?.score ?? exam.score} / {myResult?.totalPossible ?? exam.totalPossible}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-200/60 text-emerald-900 rounded-md">
                                    Released
                                  </span>
                                </div>
                              ) : (
                                <div className="p-2.5 bg-amber-50 border border-amber-200/70 rounded-xl space-y-0.5">
                                  <div className="flex items-center gap-1 text-[11px] font-bold text-amber-900">
                                    <Clock size={12} className="text-amber-600 shrink-0" />
                                    <span>Result Under Review</span>
                                  </div>
                                  <p className="text-[10px] text-amber-700 leading-snug">
                                    Results for this exam are locked by administration and will display once released by your subject teacher.
                                  </p>
                                </div>
                              )}
                            </div>
                          ) : isPendingApproval ? (
                            <p className="text-[10px] text-amber-600 font-extrabold mt-2 italic bg-amber-50 p-1 px-2 rounded">
                              ⚠️ Admin hasn't approved it to start yet.
                            </p>
                          ) : (!exam.tokens || exam.tokens.length === 0) ? (
                            <p className="text-[10px] text-amber-700 font-bold mt-2 bg-amber-50 border border-amber-200 p-1.5 rounded-lg flex items-center gap-1">
                              <ShieldAlert size={13} className="shrink-0 text-amber-600" /> Entrance tokens not generated yet. Ask Admin for token.
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="pt-4 mt-4 border-t border-slate-100">
                        {isAttempted ? (
                          <div className="space-y-2">
                            {isResultsReleased && (myResult || (exam.score !== null && exam.score !== undefined)) && (
                              <button
                                onClick={() => handleOpenResultSlip(myResult || {
                                  examTitle: exam.title,
                                  subjectName: exam.subjectName,
                                  score: exam.score,
                                  totalPossible: exam.totalPossible,
                                  submittedAt: exam.submittedAt || new Date().toISOString(),
                                  violations: 0,
                                  isPassed: (Number(exam.score) / (Number(exam.totalPossible) || 1)) >= 0.5,
                                  resultsReleased: true
                                }, exam)}
                                className="w-full py-2 bg-white hover:bg-blue-50 hover:text-[#2563EB] text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                              >
                                <FileText size={13} /> View & Print Result Slip
                              </button>
                            )}
                            {isResultsReleased && (
                              (() => {
                                const isPendingAdminCompletion = (exam.releaseResultsImmediately || myResult?.releaseResultsImmediately) && !exam.isCompleted && !exam.resultsReleased && !myResult?.resultsReleased;
                                if (isPendingAdminCompletion) {
                                  return (
                                    <div 
                                      className="w-full py-2 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 select-none"
                                      title="Answer review is locked until the Administrator marks this exam as Completed & Closed."
                                    >
                                      <Lock size={12} /> Review Locked (Awaiting Admin Completion)
                                    </div>
                                  );
                                }
                                if (myResult?.allowReview) {
                                  return (
                                    <button
                                      onClick={() => {
                                        setReviewResult(myResult);
                                        setIsReviewModalOpen(true);
                                      }}
                                      className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                                    >
                                      <CheckCircle2 size={13} /> Review Answers ({myResult.score}/{myResult.totalPossible})
                                    </button>
                                  );
                                }
                                return null;
                              })()
                            )}
                            <div 
                              className="w-full py-2.5 bg-slate-100 border border-slate-200 text-slate-500 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-not-allowed select-none"
                              title="You have taken this examination. It cannot be retaken unless an administrator unlocks it."
                            >
                              <Lock size={13} /> Examination Taken • Locked
                            </div>
                          </div>
                        ) : isPendingApproval ? (
                          <div className="w-full py-2 bg-slate-50 border border-slate-200 text-slate-400 rounded-xl text-xs font-bold text-center select-none cursor-not-allowed">
                            Awaiting Admin Activation
                          </div>
                        ) : (
                          <button
                            onClick={() => handleStartExamClick(exam)}
                            className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                              isOngoing 
                                ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm' 
                                : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-sm'
                            }`}
                          >
                            <Play size={12} fill="currentColor" /> {isOngoing ? 'Resume Paper Attempt' : 'Enter Examination'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: MY SCORES LEDGER (Grades History) */}
      {activeTab === 'results' && (
        <div className="p-8 space-y-8 max-w-4xl no-print">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Personal Score scorecard Ledger</h2>
            <p className="text-xs text-slate-500 font-medium">Verify historical examination records, performance transcripts, and print official slips</p>
          </div>

          {completedResults.length === 0 ? (
            <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl text-slate-400 text-xs font-semibold select-none">
              No completed examination records verified in your database portfolio yet.
            </div>
          ) : (
            <div className="space-y-4">
              {completedResults.map((res) => {
                const isReleased = Boolean(res.isCancelled || res.resultsReleased === true);
                const percentage = isReleased && res.totalPossible > 0 ? Math.round((res.score / res.totalPossible) * 100) : 0;
                return (
                  <div key={res.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between flex-wrap gap-4">
                    <div className="space-y-1">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{res.subjectName}</span>
                      <h4 className="font-bold text-slate-900 text-sm leading-tight">{res.examTitle}</h4>
                      <p className="text-[10px] text-slate-500 font-medium">Submitted on: {new Date(res.submittedAt).toLocaleString()}</p>
                    </div>

                    <div className="flex items-center gap-5 flex-wrap">
                      <div className="text-center">
                        <p className="text-[10px] font-bold text-slate-400 uppercase leading-none">Security Alert</p>
                        <p className={`text-xs font-bold mt-1 ${res.violations > 2 ? 'text-red-600' : 'text-slate-500'}`}>
                          {res.violations} warnings
                        </p>
                      </div>

                      <div className="text-center min-w-[70px]">
                        <p className="text-[10px] font-bold text-slate-400 uppercase leading-none">Score Grade</p>
                        {isReleased ? (
                          <div className="mt-0.5">
                            <span className="text-lg font-black text-slate-900">{res.score}</span>
                            <span className="text-xs text-slate-500 font-bold"> / {res.totalPossible}</span>
                            <span className="text-[10px] font-semibold text-slate-500 block">({percentage}%)</span>
                          </div>
                        ) : (
                          <span className="inline-block text-[10px] font-bold text-amber-600 mt-1 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                            Pending Release
                          </span>
                        )}
                      </div>

                      <div className={`p-2.5 rounded-xl border flex items-center gap-1 font-bold text-xs ${
                        !isReleased 
                          ? 'bg-amber-50 border-amber-200 text-amber-700'
                          : res.isPassed 
                            ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                            : 'bg-red-50 border-red-100 text-red-600'
                      }`}>
                        {!isReleased ? <ShieldAlert size={14} /> : res.isPassed ? <Award size={14} /> : <ShieldAlert size={14} />}
                        {!isReleased ? 'UNDER REVIEW' : res.isPassed ? 'PASSED' : 'RE-SIT'}
                      </div>

                      {/* Answers Review Button */}
                      {!isReleased ? (
                        <button
                          disabled
                          className="px-3.5 py-2 bg-slate-100 text-slate-400 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-not-allowed select-none"
                          title="Answers review will unlock once your teacher releases the official results."
                        >
                          <Lock size={13} />
                          <span>Review Locked</span>
                        </button>
                      ) : res.releaseResultsImmediately && !res.isCompleted && !res.resultsReleased ? (
                        <button
                          disabled
                          className="px-3.5 py-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-not-allowed select-none"
                          title="Answer review will unlock after the Administrator marks this examination as Completed & Closed."
                        >
                          <Lock size={13} />
                          <span>Review Locked (Exam In-Progress)</span>
                        </button>
                      ) : res.allowReview ? (
                        <button
                          onClick={() => {
                            setReviewResult(res);
                            setIsReviewModalOpen(true);
                          }}
                          className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                          title="Review examination questions, your submitted responses, and the correct solutions"
                        >
                          <CheckCircle2 size={13} />
                          <span>Review Answers</span>
                        </button>
                      ) : (
                        <span 
                          className="text-[10px] text-slate-400 font-medium italic select-none"
                          title="Answer review has been restricted for this examination."
                        >
                          Review Restricted
                        </span>
                      )}

                      {isReleased && (
                        <button
                          onClick={() => handleOpenResultSlip(res)}
                          className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-[#2563EB] border border-blue-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                        >
                          <Printer size={13} />
                          <span>Print Slip</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab: STUDENT INQUIRIES & ACADEMIC HELP */}
      {activeTab === 'inquiries' && (
        <div className="p-6 lg:p-8 space-y-6 max-w-7xl no-print">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                  Academic Support
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-500 font-medium">Interactive Learning Portal</span>
              </div>
              <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <MessageSquare className="text-[#2563EB]" size={22} />
                Ask Questions & Academic Inquiries
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Submit questions, ask for mathematical proofs or step-by-step problem breakdowns, and receive detailed guidance from your teachers.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={fetchInquiries}
                disabled={isLoadingInquiries}
                className="p-2.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
                title="Refresh inquiries"
              >
                <RefreshCw size={16} className={isLoadingInquiries ? 'animate-spin' : ''} />
              </button>
              <button
                type="button"
                onClick={() => {
                  fetchOfferedSubjects();
                  setIsAskModalOpen(true);
                }}
                className="px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Plus size={16} />
                Ask a New Question
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            {[
              { id: 'all', label: 'All Questions', count: inquiries.length },
              { id: 'pending', label: 'Awaiting Teacher', count: inquiries.filter(i => i.status === 'OPEN').length },
              { id: 'answered', label: 'Answered by Teacher', count: inquiries.filter(i => i.status === 'ANSWERED').length }
            ].map(f => (
              <button
                key={f.id}
                onClick={() => setInquiryFilter(f.id as any)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  inquiryFilter === f.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{f.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  inquiryFilter === f.id ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-600'
                }`}>
                  {f.count}
                </span>
              </button>
            ))}
          </div>

          {/* Inquiries Master-Detail View */}
          {isLoadingInquiries && inquiries.length === 0 ? (
            <div className="p-16 text-center bg-white border border-slate-200 rounded-2xl">
              <RefreshCw className="animate-spin mx-auto text-[#2563EB] mb-3" size={28} />
              <p className="text-xs font-bold text-slate-700">Loading your inquiries...</p>
            </div>
          ) : inquiries.length === 0 ? (
            <div className="p-16 text-center bg-white border border-slate-200 rounded-2xl space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center mx-auto shadow-xs">
                <HelpCircle size={28} />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-base font-bold text-slate-900">No questions asked yet</h3>
                <p className="text-xs text-slate-500 font-medium">
                  Have a question about an exam problem, a mathematical concept, or a classroom topic? Click below to ask your teacher!
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  fetchOfferedSubjects();
                  setIsAskModalOpen(true);
                }}
                className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Plus size={16} />
                Ask Your First Question
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Inquiry List */}
              <div className="lg:col-span-5 space-y-3">
                {inquiries
                  .filter(inq => {
                    if (inquiryFilter === 'pending') return inq.status === 'OPEN';
                    if (inquiryFilter === 'answered') return inq.status === 'ANSWERED';
                    return true;
                  })
                  .map(inq => {
                    const isSelected = selectedInquiry?.id === inq.id;
                    const isAnswered = inq.status === 'ANSWERED';
                    const snippet = inq.questionContent ? inq.questionContent.replace(/<[^>]+>/g, '').slice(0, 90) : '';

                    return (
                      <div
                        key={inq.id}
                        onClick={() => setSelectedInquiry(inq)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer relative ${
                          isSelected
                            ? 'bg-blue-50/70 border-[#2563EB] shadow-xs'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
                              {inq.subjectName || 'General'}
                            </span>
                            {inq.assignedTeacherName && (
                              <span className="text-[10px] text-slate-500 font-semibold">
                                • {inq.assignedTeacherName}
                              </span>
                            )}
                          </div>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 ${
                            isAnswered 
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            {isAnswered ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                            {isAnswered ? 'Answered' : 'Pending'}
                          </span>
                        </div>

                        <h4 className="text-xs font-bold text-slate-900 leading-snug line-clamp-1 mb-1">
                          {inq.title}
                        </h4>

                        <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed font-normal">
                          {snippet || '(No content preview)'}
                        </p>

                        <div className="mt-2.5 pt-2 border-t border-slate-150 flex items-center justify-between text-[10px] text-slate-400">
                          <span>{new Date(inq.createdAt).toLocaleDateString()}</span>
                          {inq.teacherReply && (
                            <span className="text-emerald-700 font-semibold flex items-center gap-1">
                              <Sparkles size={11} /> Solution provided
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>

              {/* Right Column: Inquiry Details & Discussion */}
              <div className="lg:col-span-7">
                {selectedInquiry ? (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    {/* Header */}
                    <div className="p-5 border-b border-slate-200 bg-slate-50/60 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-[#2563EB] text-white">
                            {selectedInquiry.subjectName || 'Subject Question'}
                          </span>
                          {selectedInquiry.topic && (
                            <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-200 text-slate-800">
                              {selectedInquiry.topic}
                            </span>
                          )}
                        </div>
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                          selectedInquiry.status === 'ANSWERED'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-amber-100 text-amber-800 border border-amber-300'
                        }`}>
                          {selectedInquiry.status === 'ANSWERED' ? (
                            <>
                              <CheckCircle2 size={13} />
                              Teacher Response Ready
                            </>
                          ) : (
                            <>
                              <Clock size={13} />
                              Pending Teacher Review
                            </>
                          )}
                        </span>
                      </div>

                      <h3 className="text-base font-black text-slate-900 leading-tight">
                        {selectedInquiry.title}
                      </h3>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium flex-wrap">
                        <span>Asked by you on {new Date(selectedInquiry.createdAt).toLocaleString()}</span>
                        {selectedInquiry.assignedTeacherName && (
                          <span className="text-[#2563EB] font-bold flex items-center gap-1">
                            • <UserCheck size={12} /> Assigned Teacher: {selectedInquiry.assignedTeacherName}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Question Content Box */}
                    <div className="p-5 space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-100 text-[#2563EB] flex items-center justify-center text-xs font-bold shrink-0">
                          {user?.firstName?.[0] || 'S'}
                        </div>
                        <span className="text-xs font-bold text-slate-800">Your Submitted Question & Details:</span>
                      </div>

                      <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200">
                        <RichTextDisplay
                          content={selectedInquiry.questionContent}
                          className="text-xs sm:text-sm text-slate-900 leading-relaxed font-medium"
                        />
                      </div>
                    </div>

                    {/* Teacher's Response Section */}
                    <div className="p-5 border-t border-slate-200 bg-gradient-to-b from-transparent to-slate-50/40">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold shrink-0">
                              👨‍🏫
                            </div>
                            <span className="text-xs font-bold text-slate-800">
                              Teacher's Solution & Explanation:
                            </span>
                          </div>
                          {selectedInquiry.repliedAt && (
                            <span className="text-[10px] text-slate-400 font-medium">
                              {new Date(selectedInquiry.repliedAt).toLocaleString()}
                            </span>
                          )}
                        </div>

                        {selectedInquiry.status === 'ANSWERED' && selectedInquiry.teacherReply ? (
                          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                              <Sparkles size={12} />
                              Verified Academic Solution
                            </div>
                            <RichTextDisplay
                              content={selectedInquiry.teacherReply}
                              className="text-xs sm:text-sm text-emerald-950 leading-relaxed font-medium"
                            />
                          </div>
                        ) : (
                          <div className="p-5 bg-amber-50/60 border border-amber-200/80 rounded-xl text-center space-y-1.5">
                            <Clock className="mx-auto text-amber-600" size={20} />
                            <h4 className="text-xs font-bold text-amber-950">Awaiting Teacher Response</h4>
                            <p className="text-[11px] text-amber-800 font-medium max-w-md mx-auto">
                              Your question has been sent to your teacher. Once reviewed, their detailed step-by-step solution, mathematical steps, and feedback will appear right here.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl text-slate-400 text-xs font-semibold">
                    Select a question on the left to view the details and teacher's answer.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI CBT MOCK / PRACTICE EXAMS TAB */}
      {activeTab === 'mock_exams' && (
        <div className="p-8">
          <MockPracticeExams
            token={token}
            user={user}
            offeredSubjects={offeredSubjects}
            studyGroups={studyGroupsList}
            addToast={addToast}
          />
        </div>
      )}

      {/* CLASS STUDY GROUPS & DISCUSSIONS TAB */}
      {activeTab === 'study_groups' && (
        <div className="p-8">
          <StudyGroupsChat
            token={token}
            user={user}
            offeredSubjects={offeredSubjects}
            addToast={addToast}
          />
        </div>
      )}

      {/* MODAL: ASK A QUESTION / SUBMIT ACADEMIC INQUIRY */}
      {isAskModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm no-print overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden p-6 my-8 relative">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-150">
              <div className="space-y-0.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2563EB]">
                  Student Academic Help Desk
                </span>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <HelpCircle className="text-[#2563EB]" size={18} />
                  Ask Question / Seek Teacher Clarification
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAskModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAskQuestionSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Offered Subject & Teacher <span className="text-rose-500">*</span>
                  </label>
                  {isLoadingOfferedSubjects ? (
                    <div className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-400">
                      Loading your offered subjects...
                    </div>
                  ) : offeredSubjects.length === 0 ? (
                    <div className="w-full px-3 py-2 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-medium">
                      No subjects are assigned to your class yet.
                    </div>
                  ) : (
                    <select
                      required
                      value={newInquiryForm.subjectId}
                      onChange={(e) => {
                        const selId = e.target.value;
                        const match = offeredSubjects.find(s => s.subjectId === selId);
                        setNewInquiryForm(prev => ({
                          ...prev,
                          subjectId: selId,
                          subjectName: match ? match.subjectName : ''
                        }));
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white"
                    >
                      <option value="">-- Choose one of your offered subjects --</option>
                      {offeredSubjects.map(s => (
                        <option key={s.subjectId} value={s.subjectId}>
                          {s.subjectName} {s.subjectCode ? `(${s.subjectCode})` : ''} • Teacher: {s.assignedTeacherName}
                        </option>
                      ))}
                    </select>
                  )}
                  {(() => {
                    const selectedMeta = offeredSubjects.find(s => s.subjectId === newInquiryForm.subjectId);
                    if (selectedMeta) {
                      return (
                        <div className="mt-1 flex items-center gap-1.5 text-[10px] text-blue-600 font-semibold">
                          <UserCheck size={11} />
                          <span>Routed automatically to: <strong>{selectedMeta.assignedTeacherName}</strong></span>
                        </div>
                      );
                    }
                    return null;
                  })()}
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Specific Topic / Module (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Quadratic Formula, Photosynthesis"
                    value={newInquiryForm.topic}
                    onChange={(e) => setNewInquiryForm(prev => ({ ...prev, topic: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Question Summary / Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. How to solve factorization when the leading coefficient is greater than 1?"
                  value={newInquiryForm.title}
                  onChange={(e) => setNewInquiryForm(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold text-slate-700">
                    Question Content & Math Details <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-[#2563EB] font-bold flex items-center gap-1">
                    <Sparkles size={11} />
                    Math Formula Assistant Enabled
                  </span>
                </div>
                <div className="border border-slate-200 rounded-xl overflow-hidden focus-within:border-[#2563EB]">
                  <CbtRichTextEditor
                    mode="STUDENT"
                    value={newInquiryForm.questionContent}
                    onChange={(output) => setNewInquiryForm(prev => ({ ...prev, questionContent: output.html }))}
                    placeholder="Type your academic question here. Click the Math (fx) button to add formulas, fractions, powers, and equations..."
                    minHeight="220px"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-150">
                <button
                  type="button"
                  onClick={() => setIsAskModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingInquiry}
                  className="px-6 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingInquiry ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send size={14} />
                      Send Question to Teacher
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DIALOG: Exam Start Instruction guidelines */}
      {selectedExam && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm no-print">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden p-6 relative">
            <div className="text-center space-y-1 mb-5">
              <span className="text-[9px] font-bold text-[#2563EB] uppercase tracking-widest">{selectedExam.subjectName}</span>
              <h3 className="text-base font-black text-slate-900">{selectedExam.title}</h3>
              <p className="text-[11px] text-slate-400 font-medium">Please review paper parameters before initiating</p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-3 text-xs leading-relaxed text-slate-600">
              <div className="grid grid-cols-2 gap-3 font-semibold border-b pb-2.5">
                <div>Testing Duration: <b className="text-slate-900">{selectedExam.duration} minutes</b></div>
                <div>Passing Score: <b className="text-slate-900">{selectedExam.passMark}%</b></div>
              </div>

              <div className="space-y-1">
                <p className="font-bold text-slate-800">Testing guidelines & Instructions:</p>
                <p className="text-[11px] text-slate-500 leading-normal bg-white p-2 border rounded-lg">
                  {selectedExam.instructions || 'Answer all questions. Submit before duration expires.'}
                </p>
              </div>

              {selectedExam.enforceFullScreen && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-[11px] text-red-800 space-y-1 font-sans">
                  <p className="font-bold flex items-center gap-1">
                    <ShieldAlert size={14} /> Fullscreen Lock Enforced:
                  </p>
                  <p className="leading-snug">
                    This exam requires absolute focus. Minimizing your browser tab, switching applications, or closing full-screen mode will trigger a security violation, incrementing warning counts logged directly to investigators.
                  </p>
                </div>
              )}

              {/* Token validation notice or passcode input */}
              {!selectedExam.tokens || selectedExam.tokens.length === 0 ? (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-1 text-amber-900">
                  <p className="font-extrabold text-xs flex items-center gap-1.5 text-amber-800">
                    <ShieldAlert size={16} className="text-amber-600 shrink-0" />
                    Entrance Token Required To Take Exam
                  </p>
                  <p className="text-[11px] leading-relaxed font-medium text-amber-800/90">
                    No entrance access tokens have been generated for this examination paper yet. You cannot take this exam without a token. Please tell your <b>School Administrator</b> or <b>Exam Supervisor</b> to generate access tokens and give one to you.
                  </p>
                </div>
              ) : (
                <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl space-y-2">
                  <label className="text-[10px] font-extrabold text-[#2563EB] uppercase tracking-wider block">Required Entrance Passcode</label>
                  <p className="text-[10px] text-slate-500 leading-snug">This examination requires a unique candidate access token. Please enter your 7-digit block passcode to authenticate.</p>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    placeholder="E.g. A7K9X2B"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold uppercase tracking-widest text-slate-800 outline-none focus:border-[#2563EB]"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-2 justify-end mt-6 pt-3 border-t">
              <button
                onClick={() => setSelectedExam(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer transition-all"
              >
                Go Back
              </button>
              <button
                onClick={handleBeginTesting}
                disabled={!selectedExam.tokens || selectedExam.tokens.length === 0}
                className={`px-5 py-2 text-xs font-bold rounded-xl shadow-sm transition-all ${
                  !selectedExam.tokens || selectedExam.tokens.length === 0
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'text-white bg-[#2563EB] hover:bg-[#1D4ED8] cursor-pointer'
                }`}
              >
                {!selectedExam.tokens || selectedExam.tokens.length === 0 ? 'Tokens Not Generated - Ask Admin' : 'Initiate Exam Paper'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Official Student Result Slip (Screen Preview) */}
      {viewingResultSlip && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm no-print">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden p-6 relative max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center border-b pb-3 mb-4 shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-50 text-[#2563EB] rounded-lg">
                  <FileText size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Official Candidate Result Slip</h3>
                  <p className="text-[11px] text-slate-500">Institutional Computer-Based Testing Record</p>
                </div>
              </div>
              <button
                onClick={() => setViewingResultSlip(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto pr-1 space-y-4 flex-1 text-xs">
              {/* Slip Card */}
              <div className="border-2 border-slate-300 rounded-2xl p-6 bg-slate-50/50 space-y-5">
                {/* Institutional Header */}
                <div className="text-center border-b pb-4 space-y-1">
                  {schoolSettings?.schoolLogo ? (
                    <img 
                      src={schoolSettings.schoolLogo} 
                      alt="School Logo" 
                      className="w-12 h-12 object-contain mx-auto mb-2 rounded-xl bg-white p-1 border shadow-xs" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-10 h-10 bg-[#2563EB] rounded-xl flex items-center justify-center text-white mx-auto mb-2 shadow-xs">
                      <GraduationCap size={20} />
                    </div>
                  )}
                  <h2 className="text-base font-black text-slate-950 uppercase tracking-tight">
                    {schoolSettings?.schoolName || 'Nigerian CBT Academy'}
                  </h2>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    {schoolSettings?.currentSession} Session • {schoolSettings?.currentTerm} Term
                  </p>
                </div>

                {/* Candidate & Paper Matrix */}
                <div className="grid grid-cols-2 gap-4 bg-white p-4 rounded-xl border border-slate-200">
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Candidate Information</p>
                    <p className="font-bold text-slate-900 text-sm">{user?.lastName}, {user?.firstName}</p>
                    <p className="text-slate-600">Admission No: <b className="font-mono">{user?.admissionNo || 'N/A'}</b></p>
                  </div>
                  <div className="space-y-1 text-right">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Examination Paper</p>
                    <p className="font-bold text-slate-900 text-sm">{viewingResultSlip.examTitle}</p>
                    <p className="text-slate-600">Subject: <b>{viewingResultSlip.subjectName || 'General'}</b></p>
                  </div>
                </div>

                {/* Score Breakdown Table */}
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <tbody className="divide-y divide-slate-150">
                      <tr>
                        <td className="p-3 font-semibold text-slate-600 bg-slate-50 w-1/2">Raw Score Recorded</td>
                        <td className="p-3 font-bold text-slate-900 text-sm">
                          {viewingResultSlip.score} <span className="text-xs text-slate-500 font-normal">/ {viewingResultSlip.totalPossible} Marks</span>
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-600 bg-slate-50">Score Percentage</td>
                        <td className="p-3 font-bold text-slate-900 text-sm">
                          {viewingResultSlip.totalPossible > 0 ? ((viewingResultSlip.score / viewingResultSlip.totalPossible) * 100).toFixed(1) : 0}%
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-600 bg-slate-50">Overall Standing</td>
                        <td className="p-3">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md font-bold text-xs ${
                            viewingResultSlip.isPassed 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                            {viewingResultSlip.isPassed ? <Award size={12} /> : <ShieldAlert size={12} />}
                            {viewingResultSlip.isPassed ? 'PASSED' : 'RE-SIT REQUIRED'}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-600 bg-slate-50">Security Audit Warnings</td>
                        <td className="p-3 font-mono font-bold text-slate-700">
                          {viewingResultSlip.violations || 0} Warnings Logged
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-600 bg-slate-50">Date of Submission</td>
                        <td className="p-3 text-slate-600">
                          {new Date(viewingResultSlip.submittedAt).toLocaleString()}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Verification Notice */}
                <div className="text-[10px] text-slate-400 text-center space-y-1">
                  <p>Electronically certified record authenticated via the Center CBT Testing Engine.</p>
                </div>
              </div>
            </div>

            <div className="flex gap-2 justify-end mt-4 pt-3 border-t shrink-0">
              <button
                onClick={() => setViewingResultSlip(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer transition-all"
              >
                Close Preview
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
              >
                <Printer size={14} />
                Print Official Slip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT-ONLY EMBEDDABLE SHEET FOR BROWSER PRINT DIALOG */}
      {viewingResultSlip && (
        <div className="hidden print:block absolute inset-0 bg-white text-black p-10 font-sans z-[99999]">
          <div className="max-w-3xl mx-auto border-4 border-double border-slate-400 p-8 space-y-6">
            <div className="text-center border-b pb-4 space-y-1">
              <h1 className="text-2xl font-black uppercase tracking-tight">
                {schoolSettings?.schoolName || 'CBT Institutional Academy'}
              </h1>
              <p className="text-xs text-slate-600 font-bold uppercase mt-1">
                Official Candidate Examination Result Slip
              </p>
              <p className="text-[11px] text-slate-500 font-medium">
                {schoolSettings?.currentSession} Academic Session • {schoolSettings?.currentTerm} Term
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs font-medium text-slate-700">
              <div>
                <p><b>Candidate:</b> {user?.lastName}, {user?.firstName}</p>
                <p><b>Admission No:</b> {user?.admissionNo || 'N/A'}</p>
              </div>
              <div className="text-right">
                <p><b>Examination:</b> {viewingResultSlip.examTitle}</p>
                <p><b>Subject:</b> {viewingResultSlip.subjectName || 'General'}</p>
                <p><b>Score Grade:</b> {viewingResultSlip.totalPossible > 0 ? ((viewingResultSlip.score / viewingResultSlip.totalPossible) * 100).toFixed(1) : 0}%</p>
              </div>
            </div>

            <table className="w-full text-left border-collapse text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300">
                  <th className="p-3 border-r border-slate-300 font-bold">Assessment Field</th>
                  <th className="p-3 font-bold">Evaluation Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="p-3 font-semibold border-r border-slate-300">Raw Score Scorecard</td>
                  <td className="p-3 font-bold">{viewingResultSlip.score} / {viewingResultSlip.totalPossible} Marks</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold border-r border-slate-300">Grade Percentage</td>
                  <td className="p-3 font-bold">
                    {viewingResultSlip.totalPossible > 0 ? ((viewingResultSlip.score / viewingResultSlip.totalPossible) * 100).toFixed(1) : 0}%
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold border-r border-slate-300">Standing Evaluation</td>
                  <td className="p-3 font-bold uppercase">
                    {viewingResultSlip.isPassed ? 'PASSED' : 'RE-SIT REQUIRED'}
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold border-r border-slate-300">Security Violations Count</td>
                  <td className="p-3 font-mono">{viewingResultSlip.violations || 0} Warnings</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold border-r border-slate-300">Submission Date/Time</td>
                  <td className="p-3">{new Date(viewingResultSlip.submittedAt).toLocaleString()}</td>
                </tr>
              </tbody>
            </table>

            <div className="pt-8 border-t flex justify-between items-center text-[10px] text-slate-400 font-mono">
              <p>Autogenerated Report • Nigerian Educational CBT Testing Terminal</p>
              <p>Print timestamp: {new Date().toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      )}

      {/* Answer Review Solution Modal */}
      <AnswerReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        result={reviewResult}
        token={token}
        schoolSettings={schoolSettings}
        onAskQuestion={handleReviewAskQuestion}
      />

    </DashboardLayout>
  );
}
