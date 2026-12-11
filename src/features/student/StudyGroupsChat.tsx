/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, Plus, MessageSquare, Send, ShieldAlert, Sparkles, 
  Crown, UserCheck, Lock, Unlock, Hash, BookOpen, AlertCircle, RefreshCw,
  Paperclip, Play, HelpCircle, Eye, EyeOff, FileText, Download, X,
  Reply, BarChart2, Award, ShieldCheck, AtSign, Info, Trophy, Check
} from 'lucide-react';
import { StudyGroup, GroupMessage, ThinkingAnswer, MockExam } from '../../types';
import { CbtRichTextEditor } from '../../components/common/CbtRichTextEditor';
import RichTextDisplay from '../../components/common/RichTextDisplay';
import { CreateGroupMockExamModal, GroupMockExamTakerModal } from './components/GroupMockExamModal';
import { EditMockExamModal } from './components/EditMockExamModal';
import { MockExamSubmissionsModal } from './components/MockExamSubmissionsModal';
import { StudentMockExamAttemptsModal } from './components/StudentMockExamAttemptsModal';
import { 
  CreatePollModal, 
  CreateQuestionnaireModal, 
  AnswerQuestionnaireModal, 
  PollAnalyticsModal, 
  QuestionnaireAnalyticsModal 
} from './components/GroupPollQuestionnaireModals';
import { GroupSettingsModal } from './components/GroupSettingsModal';
import { CreatePrivateGroupModal } from './components/CreatePrivateGroupModal';

interface StudyGroupsChatProps {
  token: string | null;
  user: any;
  offeredSubjects?: Array<{ 
    subjectId: string; 
    subjectName: string; 
    subjectCode?: string; 
    classId?: string;
    className?: string;
    assignedTeacherId?: string; 
    assignedTeacherName?: string 
  }>;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

/**
 * Extracts YouTube 11-character video ID from raw text or URLs.
 */
export function extractYouTubeVideoId(content: string): string | null {
  if (!content) return null;
  const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const match = content.match(regExp);
  return match && match[1] ? match[1] : null;
}

export default function StudyGroupsChat({
  token,
  user,
  offeredSubjects = [],
  addToast
}: StudyGroupsChatProps) {
  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [activeGroup, setActiveGroup] = useState<StudyGroup | null>(null);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);

  // Unread message tracking
  const [unreadSummary, setUnreadSummary] = useState<{ totalUnread: number; byGroup: Record<string, number> }>({
    totalUnread: 0,
    byGroup: {}
  });

  // Group members (for mentions and audience targeting)
  const [groupMembers, setGroupMembers] = useState<any[]>([]);

  // Reply state
  const [replyingToMessage, setReplyingToMessage] = useState<GroupMessage | null>(null);

  // New message state
  const [messageContent, setMessageContent] = useState('');
  const [messageType, setMessageType] = useState<'TEXT' | 'THINKING_PROMPT' | 'ANONYMOUS_PROMPT'>('TEXT');
  const [isSending, setIsSending] = useState(false);
  const [showMentionPicker, setShowMentionPicker] = useState(false);

  // Attachments
  const [attachedFile, setAttachedFile] = useState<{ name: string; url: string; size: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Thinking or Anonymous prompt response modal
  const [answeringMsg, setAnsweringMsg] = useState<GroupMessage | null>(null);
  const [promptAnswerText, setPromptAnswerText] = useState('');
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);

  // Viewing thinking answers modal (for instructors & group admins)
  const [viewingThinkingMsg, setViewingThinkingMsg] = useState<GroupMessage | null>(null);

  // Modals state
  const [isCreatePrivateModalOpen, setIsCreatePrivateModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isCreateMockModalOpen, setIsCreateMockModalOpen] = useState(false);
  const [takingMockExamId, setTakingMockExamId] = useState<string | null>(null);
  const [submissionsMockExamId, setSubmissionsMockExamId] = useState<string | null>(null);
  const [editingMockExam, setEditingMockExam] = useState<any | null>(null);
  const [studentAttemptsExam, setStudentAttemptsExam] = useState<MockExam | null>(null);
  const [isCreatePollModalOpen, setIsCreatePollModalOpen] = useState(false);
  const [isCreateQuestionnaireModalOpen, setIsCreateQuestionnaireModalOpen] = useState(false);
  const [answeringQuestionnaireMsg, setAnsweringQuestionnaireMsg] = useState<GroupMessage | null>(null);
  const [viewingPollAnalyticsMsg, setViewingPollAnalyticsMsg] = useState<GroupMessage | null>(null);
  const [viewingQuestionnaireAnalyticsMsg, setViewingQuestionnaireAnalyticsMsg] = useState<GroupMessage | null>(null);

  // Auto-scroll anchor
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isTeacherOrAdmin = user?.role === 'TEACHER' || user?.role === 'ADMIN';
  const isGroupAdmin = Boolean(
    isTeacherOrAdmin || 
    activeGroup?.adminIds?.includes(user?.id) ||
    activeGroup?.creatorId === user?.id ||
    activeGroup?.groupLeaderId === user?.id
  );
  const canPostSpecialPrompts = isGroupAdmin;
  const canCreatePolls = isGroupAdmin || activeGroup?.canCreatePolls === 'ALL';

  const isLockedForCurrentUser = Boolean(activeGroup?.isLocked && !isGroupAdmin);

  // Fetch groups
  const fetchGroups = async () => {
    if (!token) return;
    try {
      setIsLoadingGroups(true);
      const res = await fetch('/api/study-groups', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setGroups(data);
        if (!activeGroup && data.length > 0) {
          handleSelectGroup(data[0]);
        } else if (activeGroup) {
          const updatedActive = data.find((g: any) => g.id === activeGroup.id);
          if (updatedActive) setActiveGroup(updatedActive);
        }
      }
    } catch (err) {
      console.error('Failed to load study groups', err);
    } finally {
      setIsLoadingGroups(false);
    }
  };

  // Fetch unread summary
  const fetchUnreadSummary = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/study-groups/unread-summary', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUnreadSummary(data);
      }
    } catch (err) {
      console.error('Failed to load unread summary', err);
    }
  };

  // Fetch messages in active group
  const fetchMessages = async (groupId: string) => {
    if (!token) return;
    try {
      setIsLoadingMessages(true);
      const res = await fetch(`/api/study-groups/${groupId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      } else if (res.status === 403) {
        const err = await res.json().catch(() => ({}));
        addToast(err.error || 'This group is suspended for exam security.', 'warning');
      }
    } catch (err) {
      console.error('Failed to load group messages', err);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // Fetch group members
  const fetchGroupMembers = async (groupId: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/study-groups/${groupId}/members`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setGroupMembers(data);
      }
    } catch (err) {
      console.error('Failed to fetch group members', err);
    }
  };

  // Select group and mark as read
  const handleSelectGroup = async (group: StudyGroup) => {
    setActiveGroup(group);
    setReplyingToMessage(null);
    setMessageContent('');
    setAttachedFile(null);

    // Mark as read immediately
    if (token) {
      fetch(`/api/study-groups/${group.id}/mark-read`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      }).catch(console.error);

      setUnreadSummary(prev => ({
        totalUnread: Math.max(0, prev.totalUnread - (prev.byGroup[group.id] || 0)),
        byGroup: { ...prev.byGroup, [group.id]: 0 }
      }));
    }
  };

  useEffect(() => {
    fetchGroups();
    fetchUnreadSummary();

    const interval = setInterval(() => {
      fetchUnreadSummary();
    }, 12000);

    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    if (activeGroup) {
      fetchMessages(activeGroup.id);
      fetchGroupMembers(activeGroup.id);
    }
  }, [activeGroup?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle local file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('video/') || file.name.match(/\.(mp4|mov|avi|mkv|wmv|flv|webm)$/i)) {
      addToast('Direct video uploads are disabled. Please paste a YouTube link instead to embed an inline video player!', 'warning');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      addToast('Document size exceeds 15MB limit.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      setAttachedFile({
        name: file.name,
        url: evt.target?.result as string,
        size: file.size
      });
      addToast(`Attached: ${file.name}`, 'info');
    };
    reader.readAsDataURL(file);
  };

  // Send message
  const handleSendMessage = async () => {
    if (!activeGroup || (!messageContent.trim() && !attachedFile)) return;

    if (activeGroup.isSuspended) {
      addToast('Cannot send message: This group is currently suspended by Administration.', 'error');
      return;
    }

    if (isLockedForCurrentUser) {
      addToast('This group is currently locked by administrators. Only teachers and class monitors can post.', 'warning');
      return;
    }

    // Check @all permission
    if (messageContent.includes('@all')) {
      if (activeGroup.mentionAllPermission === 'ADMINS_ONLY' && !isGroupAdmin) {
        addToast('Only group admins, teachers, and class monitors can use @all in this group.', 'error');
        return;
      }
    }

    try {
      setIsSending(true);

      const youtubeId = extractYouTubeVideoId(messageContent) || undefined;
      const type = messageType;

      const payload: any = {
        content: messageContent.trim() || (attachedFile ? `Attached document: ${attachedFile.name}` : ''),
        type,
        youtubeId
      };

      if (replyingToMessage) {
        payload.replyTo = {
          id: replyingToMessage.id,
          senderName: replyingToMessage.senderName,
          content: replyingToMessage.content.slice(0, 120)
        };
      }

      if (attachedFile) {
        payload.attachmentName = attachedFile.name;
        payload.attachmentUrl = attachedFile.url;
        payload.attachmentSize = attachedFile.size;
      }

      const res = await fetch(`/api/study-groups/${activeGroup.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to post message');
      }

      const newMsg = await res.json();
      setMessages(prev => [...prev, newMsg]);
      setMessageContent('');
      setAttachedFile(null);
      setReplyingToMessage(null);
      setMessageType('TEXT');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      addToast(err.message || 'Error sending message', 'error');
    } finally {
      setIsSending(false);
    }
  };

  // Submit Answer to Thinking/Anonymous prompt
  const handleSubmitAnswerToPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answeringMsg || !promptAnswerText.trim()) return;

    try {
      setIsSubmittingAnswer(true);
      const res = await fetch(`/api/study-groups/messages/${answeringMsg.id}/answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ answerText: promptAnswerText.trim() })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to submit response');
      }

      const data = await res.json();
      addToast(answeringMsg.type === 'THINKING_PROMPT' 
        ? 'Answer submitted securely! Only your teacher will see it.' 
        : 'Anonymous response posted!', 'success');

      setMessages(prev => prev.map(m => m.id === answeringMsg.id ? data.messageItem : m));
      setAnsweringMsg(null);
      setPromptAnswerText('');
    } catch (err: any) {
      addToast(err.message || 'Error submitting response', 'error');
    } finally {
      setIsSubmittingAnswer(false);
    }
  };

  // Handle Poll Vote
  const handleVotePoll = async (messageId: string, optionId: string) => {
    try {
      const res = await fetch(`/api/study-groups/messages/${messageId}/poll-vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ optionId })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to record vote');
      }

      const data = await res.json();
      setMessages(prev => prev.map(m => m.id === messageId ? data.messageItem : m));
      addToast('Vote recorded!', 'success');
    } catch (err: any) {
      addToast(err.message || 'Error casting vote', 'error');
    }
  };

  // Insert mention into editor
  const handleInsertMention = (mentionTag: string) => {
    setMessageContent(prev => prev ? `${prev} ${mentionTag} ` : `${mentionTag} `);
    setShowMentionPicker(false);
  };

  return (
    <div className="h-[calc(100vh-140px)] min-h-[580px] bg-white border border-slate-200 rounded-3xl shadow-sm flex overflow-hidden">
      {/* LEFT SIDEBAR: Group Channels */}
      <div className="w-64 sm:w-72 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold shadow-xs">
              <Users size={16} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-black text-xs text-white tracking-wide uppercase">Class Study Hub</h3>
                {unreadSummary.totalUnread > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-rose-600 text-white animate-pulse">
                    {unreadSummary.totalUnread} new
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-400">Class & Peer Learning</p>
            </div>
          </div>

          <button
            onClick={() => setIsCreatePrivateModalOpen(true)}
            className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg cursor-pointer transition-all flex items-center gap-1"
            title="Create Private Study Group"
          >
            <Plus size={14} />
          </button>
        </div>

        {/* Groups List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center justify-between">
            <span>Study Channels ({groups.length})</span>
          </div>

          {isLoadingGroups ? (
            <p className="text-xs text-slate-500 p-2">Loading channels...</p>
          ) : groups.length === 0 ? (
            <div className="text-center p-6 text-slate-500 space-y-2">
              <Users size={24} className="mx-auto opacity-40" />
              <p className="text-xs">No study groups yet.</p>
              <button
                onClick={() => setIsCreatePrivateModalOpen(true)}
                className="text-xs text-indigo-400 hover:underline font-bold cursor-pointer"
              >
                + Start Study Group
              </button>
            </div>
          ) : (
            groups.map(grp => {
              const isSelected = activeGroup?.id === grp.id;
              const isClassGrp = grp.type === 'CLASS_DEFAULT' || grp.isClassGroup;
              const unreadCount = unreadSummary.byGroup[grp.id] || 0;

              return (
                <button
                  key={grp.id}
                  onClick={() => handleSelectGroup(grp)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white font-bold shadow-xs'
                      : 'hover:bg-slate-800 text-slate-300'
                  }`}
                >
                  <div className="min-w-0 flex-1 mr-2">
                    <div className="flex items-center gap-2 truncate">
                      <span className="text-slate-400 font-mono shrink-0">
                        {isClassGrp ? <Crown size={13} className="text-amber-400" /> : <Hash size={13} />}
                      </span>
                      <span className="truncate">{grp.name}</span>
                    </div>
                    <div className={`text-[10px] truncate mt-0.5 font-normal ${isSelected ? 'text-indigo-100' : 'text-slate-400'}`}>
                      <span>Class: <b>{grp.className || 'General'}</b></span>
                      <span className="mx-1">•</span>
                      <span>Subj: <b>{grp.subjectName || (grp.subjects && grp.subjects.length > 0 ? grp.subjects.map((s: any) => s.subjectName).join(', ') : 'All Subjects')}</b></span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {grp.isLocked && (
                      <span title="Locked to members">
                        <Lock size={11} className="text-amber-400 shrink-0" />
                      </span>
                    )}

                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black text-white bg-rose-600 shadow-sm animate-scale-in">
                        {unreadCount}
                      </span>
                    )}

                    {grp.isSuspended && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 font-bold uppercase shrink-0 border border-rose-800">
                        Exam Locked
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Info */}
        <div className="p-3 border-t border-slate-800 text-[10px] text-slate-400 bg-slate-950/60 leading-normal">
          <p className="flex items-center gap-1 text-slate-300 font-bold mb-0.5">
            <UserCheck size={11} className="text-emerald-400" /> Institutional Governance
          </p>
          Assigned subject teachers & class monitors serve as admins across all study channels.
        </div>
      </div>

      {/* RIGHT SIDE: Active Chat Room */}
      <div className="flex-1 flex flex-col bg-slate-50 min-w-0">
        {activeGroup ? (
          <>
            {/* Top Group Header */}
            <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shadow-xs shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold shrink-0">
                  <Hash size={20} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-bold text-slate-900 truncate">{activeGroup.name}</h2>
                    {(activeGroup.type === 'CLASS_DEFAULT' || activeGroup.isClassGroup) ? (
                      <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                        Official Class Group
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200 px-2 py-0.5 rounded-full">
                        Private Study Group
                      </span>
                    )}
                    {activeGroup.isLocked && (
                      <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Lock size={10} /> Locked to Members
                      </span>
                    )}
                    {activeGroup.isSuspended && (
                      <span className="text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Lock size={10} /> Suspended for Examination Security
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 truncate flex items-center gap-2 mt-0.5">
                    <span>Class: <b className="text-slate-800 font-semibold">{activeGroup.className || 'General Class'}</b></span>
                    <span className="text-slate-300">•</span>
                    <span>Subject: <b className="text-slate-800 font-semibold">{activeGroup.subjectName || (activeGroup.subjects && activeGroup.subjects.length > 0 ? activeGroup.subjects.map((s: any) => s.subjectName).join(', ') : 'All Subjects')}</b></span>
                    <span className="text-slate-300">•</span>
                    <span>Instructor/Lead: <span className="text-slate-700">{activeGroup.teacherName || activeGroup.creatorName}</span></span>
                  </p>
                  {activeGroup.description && (
                    <p className="text-[11px] text-slate-400 italic truncate mt-0.5">
                      {activeGroup.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons in Header */}
              <div className="flex items-center gap-2 shrink-0">
                {/* Assign Mock Practice Exam Button (Teachers, Leaders, Monitors) */}
                {canPostSpecialPrompts && (
                  <button
                    onClick={() => setIsCreateMockModalOpen(true)}
                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                    title="Assign Mock Practice Exam to Group"
                  >
                    <Award size={14} className="text-indigo-600" />
                    <span className="hidden md:inline">Assign Mock Exam</span>
                  </button>
                )}

                {/* Group Settings / Moderation Button */}
                {isGroupAdmin && (
                  <button
                    onClick={() => setIsSettingsModalOpen(true)}
                    className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-600 cursor-pointer transition-colors"
                    title="Group Settings & Moderation Rules"
                  >
                    <ShieldCheck size={16} />
                  </button>
                )}

                <button
                  onClick={() => fetchMessages(activeGroup.id)}
                  className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-600 cursor-pointer transition-colors"
                  title="Refresh Messages"
                >
                  <RefreshCw size={14} />
                </button>
              </div>
            </div>

            {/* Suspended Alert Notice */}
            {activeGroup.isSuspended && (
              <div className="p-3 bg-rose-50 border-b border-rose-200 flex items-center gap-2 text-xs text-rose-800 font-semibold shrink-0">
                <ShieldAlert size={16} className="text-rose-600 shrink-0" />
                This study group has been locked down by the school administration for examination integrity. Group discussions are paused until exams conclude.
              </div>
            )}

            {/* Locked Group Alert Notice */}
            {activeGroup.isLocked && (
              <div className="p-2.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-2 text-xs text-amber-900 font-medium shrink-0">
                <div className="flex items-center gap-2">
                  <Lock size={14} className="text-amber-600 shrink-0" />
                  <span>Group Locked: Only teachers, group leaders, and class monitors can post messages.</span>
                </div>
                {isGroupAdmin && (
                  <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full uppercase">
                    Admin Access Active
                  </span>
                )}
              </div>
            )}

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {isLoadingMessages ? (
                <div className="p-12 text-center text-xs text-slate-400">Loading discussion...</div>
              ) : messages.length === 0 ? (
                <div className="p-12 text-center space-y-2 text-slate-400">
                  <MessageSquare size={32} className="mx-auto opacity-30" />
                  <p className="text-xs font-semibold">No messages in #{activeGroup.name} yet.</p>
                  <p className="text-[11px]">Start the peer study discussion, share notes, or post learning videos below!</p>
                </div>
              ) : (
                messages.map(msg => {
                  const isMine = msg.senderId === user?.id;
                  const isTeacher = msg.senderRole === 'TEACHER';
                  const isAdmin = msg.senderRole === 'ADMIN';
                  const youtubeId = msg.youtubeId || extractYouTubeVideoId(msg.content);

                  // Message types
                  const isThinkingPrompt = msg.type === 'THINKING_PROMPT';
                  const isAnonymousPrompt = msg.type === 'ANONYMOUS_PROMPT';
                  const isPoll = msg.type === 'POLL';
                  const isQuestionnaire = msg.type === 'QUESTIONNAIRE';
                  const isMockAnnouncement = msg.type === 'MOCK_EXAM_ANNOUNCEMENT';
                  const hasAnsweredThinking = (msg.thinkingAnswers || []).some(a => a.studentId === user?.id);

                  // Analytics rights for poll / questionnaire
                  const canInspectAnalytics = Boolean(
                    isTeacherOrAdmin || 
                    isGroupAdmin || 
                    msg.senderId === user?.id
                  );

                  return (
                    <div 
                      key={msg.id}
                      className={`flex gap-3 max-w-2xl group ${isMine ? 'ml-auto flex-row-reverse' : ''}`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                        isTeacher 
                          ? 'bg-amber-100 text-amber-800 border border-amber-300' 
                          : isAdmin
                          ? 'bg-purple-100 text-purple-800 border border-purple-300'
                          : isMine
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}>
                        {msg.senderName?.[0] || 'U'}
                      </div>

                      <div className={`space-y-1.5 ${isMine ? 'items-end' : 'items-start'} max-w-xl flex-1`}>
                        <div className={`flex items-center gap-1.5 text-[10px] text-slate-400 ${isMine ? 'justify-end' : ''}`}>
                          <span className="font-bold text-slate-700">{msg.senderName}</span>
                          {(isTeacher || isAdmin) && (
                            <span className="px-1 py-0.2 rounded font-black uppercase text-[9px] bg-amber-100 text-amber-900 border border-amber-300">
                              {msg.senderRole}
                            </span>
                          )}
                          <span>• {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>

                          {/* Quick Reply Trigger button */}
                          {!activeGroup.isSuspended && !isLockedForCurrentUser && (
                            <button
                              onClick={() => setReplyingToMessage(msg)}
                              className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-blue-600 transition-opacity cursor-pointer ml-1"
                              title="Reply to message"
                            >
                              <Reply size={12} />
                            </button>
                          )}
                        </div>

                        {/* Message Box */}
                        <div className={`p-4 rounded-2xl text-xs leading-relaxed ${
                          isThinkingPrompt 
                            ? 'bg-amber-50/95 border border-amber-200 text-amber-950 shadow-xs'
                            : isAnonymousPrompt
                            ? 'bg-purple-50/95 border border-purple-200 text-purple-950 shadow-xs'
                            : isPoll
                            ? 'bg-blue-50/90 border border-blue-200 text-blue-950 shadow-xs'
                            : isQuestionnaire
                            ? 'bg-purple-50/90 border border-purple-200 text-purple-950 shadow-xs'
                            : isMockAnnouncement
                            ? 'bg-indigo-50/90 border border-indigo-200 text-indigo-950 shadow-xs'
                            : isMine 
                            ? 'bg-[#2563EB] text-white shadow-xs' 
                            : 'bg-white border border-slate-200 text-slate-800 shadow-xs'
                        }`}>
                          
                          {/* Replying quote preview */}
                          {msg.replyTo && (
                            <div className={`mb-2.5 pl-2.5 py-1 border-l-2 rounded text-[11px] italic ${
                              isMine ? 'border-white/60 bg-black/10 text-white/90' : 'border-indigo-400 bg-slate-100/90 text-slate-600'
                            }`}>
                              <strong className={isMine ? 'text-white' : 'text-slate-800'}>@{msg.replyTo.senderName}:</strong> {msg.replyTo.content}
                            </div>
                          )}

                          {/* Thinking Question Banner */}
                          {isThinkingPrompt && (
                            <div className="flex items-center gap-1.5 mb-2 font-bold text-amber-800 text-[11px] pb-1 border-b border-amber-200/60">
                              <EyeOff size={13} className="text-amber-600 shrink-0" />
                              <span>Thinking Question (Instructor Visibility Only)</span>
                            </div>
                          )}

                          {/* Anonymous Question Banner */}
                          {isAnonymousPrompt && (
                            <div className="flex items-center gap-1.5 mb-2 font-bold text-purple-800 text-[11px] pb-1 border-b border-purple-200/60">
                              <HelpCircle size={13} className="text-purple-600 shrink-0" />
                              <span>Anonymous Reflection Prompt</span>
                            </div>
                          )}

                          {/* Standard Message Content with KaTeX & Rich Text */}
                          {!isPoll && !isQuestionnaire && !isMockAnnouncement && (
                            <RichTextDisplay content={msg.content} />
                          )}

                          {/* Inline YouTube Video Embed Player */}
                          {youtubeId && (
                            <div className="mt-3 overflow-hidden rounded-xl border border-slate-300/80 shadow-xs bg-black">
                              <div className="relative pb-[56.25%] h-0">
                                <iframe
                                  src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`}
                                  title="Learning Video"
                                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                  allowFullScreen
                                  className="absolute top-0 left-0 w-full h-full border-0"
                                />
                              </div>
                              <div className="p-2 bg-slate-900 text-white text-[10px] font-bold flex items-center justify-between">
                                <span className="flex items-center gap-1 text-red-400">
                                  <Play size={11} className="fill-red-400" /> Embedded Learning Video
                                </span>
                                <span className="text-slate-400 font-normal">Plays inline without leaving the room</span>
                              </div>
                            </div>
                          )}

                          {/* Document Attachment Preview */}
                          {msg.attachmentUrl && (
                            <div className="mt-3 p-2.5 rounded-xl bg-black/5 border border-black/10 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 truncate">
                                <FileText size={16} className="shrink-0 text-blue-600" />
                                <div className="truncate text-[11px]">
                                  <p className="font-bold truncate">{msg.attachmentName || 'Attached Document'}</p>
                                  {msg.attachmentSize && (
                                    <p className="text-[9px] opacity-75">{(msg.attachmentSize / 1024).toFixed(1)} KB</p>
                                  )}
                                </div>
                              </div>
                              <a
                                href={msg.attachmentUrl}
                                download={msg.attachmentName || 'document'}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1.5 hover:bg-black/10 rounded-lg text-current cursor-pointer transition-colors"
                                title="Download Document"
                              >
                                <Download size={14} />
                              </a>
                            </div>
                          )}

                          {/* POLL CARD IN FEED */}
                          {isPoll && msg.pollData && (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between gap-2 border-b border-blue-200/60 pb-1.5">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1">
                                  <BarChart2 size={12} /> Class Poll
                                </span>
                                {canInspectAnalytics && (
                                  <button
                                    onClick={() => setViewingPollAnalyticsMsg(msg)}
                                    className="text-[10px] font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1 cursor-pointer"
                                  >
                                    <Eye size={11} /> Inspect Breakdown
                                  </button>
                                )}
                              </div>

                              <h4 className="font-bold text-xs text-blue-950">{msg.pollData.question}</h4>

                              <div className="space-y-2">
                                {msg.pollData.options.map((opt, idx) => {
                                  const totalVotes = msg.pollData?.options.reduce((acc, o) => acc + (o.voterIds?.length || 0), 0) || 0;
                                  const count = opt.voterIds?.length || 0;
                                  const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                                  const hasVotedThis = opt.voterIds?.includes(user?.id);

                                  return (
                                    <button
                                      key={opt.id || idx}
                                      onClick={() => handleVotePoll(msg.id, opt.id)}
                                      className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer relative overflow-hidden flex items-center justify-between gap-2 ${
                                        hasVotedThis 
                                          ? 'bg-blue-100 border-blue-400 font-bold text-blue-950' 
                                          : 'bg-white border-blue-150 hover:bg-blue-50/80 text-blue-900'
                                      }`}
                                    >
                                      {/* Background percentage bar */}
                                      <div 
                                        className="absolute left-0 top-0 bottom-0 bg-blue-200/50 -z-0 transition-all duration-500" 
                                        style={{ width: `${pct}%` }} 
                                      />
                                      <span className="relative z-10 text-xs flex items-center gap-1.5">
                                        {hasVotedThis && <Check size={12} className="text-blue-700" />}
                                        {opt.text}
                                      </span>
                                      <span className="relative z-10 text-[10px] font-bold text-blue-700">
                                        {count} ({pct}%)
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* QUESTIONNAIRE CARD IN FEED */}
                          {isQuestionnaire && msg.questionnaireData && (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between gap-2 border-b border-purple-200/60 pb-1.5">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 flex items-center gap-1">
                                  <FileText size={12} /> Survey Questionnaire
                                </span>
                                {canInspectAnalytics && (
                                  <button
                                    onClick={() => setViewingQuestionnaireAnalyticsMsg(msg)}
                                    className="text-[10px] font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1 cursor-pointer"
                                  >
                                    <Eye size={11} /> Analysis & Responses ({msg.questionnaireData.responses?.length || 0})
                                  </button>
                                )}
                              </div>

                              {/* Confidential Target Warning Banner */}
                              {msg.isConfidentialTarget && (
                                <div className="p-2.5 bg-amber-100/80 border border-amber-300 rounded-xl text-[11px] text-amber-950 leading-normal">
                                  <p className="font-bold flex items-center gap-1 text-amber-900">
                                    <AlertCircle size={12} /> Confidential Selection
                                  </p>
                                  Please answer this questionnaire directly. <strong>Do not discuss it in the group chat</strong>, as you were randomly selected as a confidential respondent.
                                </div>
                              )}

                              <div>
                                <h4 className="font-bold text-xs text-purple-950">{msg.questionnaireData.title}</h4>
                                {msg.questionnaireData.description && (
                                  <p className="text-[11px] text-purple-800/80 mt-0.5">{msg.questionnaireData.description}</p>
                                )}
                              </div>

                              <div className="flex items-center justify-between pt-1">
                                <span className="text-[10px] text-purple-700 font-semibold">
                                  {msg.questionnaireData.questions.length} Question{msg.questionnaireData.questions.length === 1 ? '' : 's'}
                                </span>

                                <button
                                  onClick={() => setAnsweringQuestionnaireMsg(msg)}
                                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs flex items-center gap-1"
                                >
                                  Answer Questionnaire
                                </button>
                              </div>
                            </div>
                          )}

                          {/* MOCK EXAM ANNOUNCEMENT CARD IN FEED */}
                          {isMockAnnouncement && (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between gap-2 border-b border-indigo-200/60 pb-1.5">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 flex items-center gap-1">
                                  <Trophy size={12} /> Group Mock Practice Exam
                                </span>
                                <span className="text-[10px] bg-indigo-100 text-indigo-800 font-bold px-2 py-0.5 rounded-full">
                                  {msg.mockExamDuration || 20} Mins
                                </span>
                              </div>

                              <div>
                                <h4 className="font-bold text-xs text-indigo-950">{msg.mockExamTitle || msg.content}</h4>
                                <p className="text-[11px] text-indigo-800/80 mt-0.5">
                                  Assigned to #{activeGroup.name}. All members can participate and compare their knowledge!
                                </p>
                              </div>

                              <div className="flex items-center justify-between pt-1">
                                <span className="text-[10px] text-indigo-700 font-bold">
                                  {msg.mockExamQuestionCount || 10} Questions
                                </span>

                                {isTeacherOrAdmin ? (
                                  <button
                                    onClick={() => setSubmissionsMockExamId(msg.mockExamId || '')}
                                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs flex items-center gap-1.5"
                                    title="View candidate submissions and performance analytics"
                                  >
                                    <BarChart2 size={13} />
                                    <span>View Performance Analytics</span>
                                  </button>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={() => setStudentAttemptsExam({
                                        id: msg.mockExamId || '',
                                        title: msg.mockExamTitle || msg.content || 'Group Practice Exam',
                                        subjectId: '',
                                        subjectName: activeGroup?.name || 'Group Practice',
                                        classId: activeGroup?.classId || '',
                                        duration: msg.mockExamDuration || 20,
                                        questions: [],
                                        creatorId: msg.senderId,
                                        creatorName: msg.senderName,
                                        creatorRole: (msg.senderRole === 'TEACHER' ? 'TEACHER' : 'STUDENT') as 'TEACHER' | 'STUDENT',
                                        createdAt: msg.createdAt,
                                        studyGroupId: activeGroup?.id,
                                        studyGroupName: activeGroup?.name,
                                        allowRetakes: true
                                      })}
                                      className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1"
                                      title="Review your previous attempts and rationales"
                                    >
                                      <Award size={12} className="text-amber-500" />
                                      <span>My Attempts</span>
                                    </button>

                                    {isGroupAdmin && (
                                      <button
                                        onClick={() => setSubmissionsMockExamId(msg.mockExamId || '')}
                                        className="px-3 py-1.5 bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1"
                                        title="View group submissions and performance analytics"
                                      >
                                        <BarChart2 size={12} />
                                        <span>View Results</span>
                                      </button>
                                    )}
                                    <button
                                      onClick={() => setTakingMockExamId(msg.mockExamId || '')}
                                      className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs flex items-center gap-1.5"
                                    >
                                      <Play size={13} />
                                      <span>Take Mock Exam</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Thinking Question Student Interactive Response Bar */}
                          {isThinkingPrompt && user?.role === 'STUDENT' && (
                            <div className="mt-3 pt-2 border-t border-amber-200/80 flex items-center justify-between gap-2">
                              {hasAnsweredThinking ? (
                                <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                                  ✓ Your response has been submitted to your teacher
                                </span>
                              ) : (
                                <span className="text-[10px] text-amber-700 font-medium">
                                  Submit your response privately to your teacher
                                </span>
                              )}
                              <button
                                onClick={() => {
                                  setAnsweringMsg(msg);
                                  setPromptAnswerText('');
                                }}
                                className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                              >
                                {hasAnsweredThinking ? 'Update Answer' : 'Answer Question'}
                              </button>
                            </div>
                          )}

                          {/* Thinking Question Teacher View Student Answers */}
                          {isThinkingPrompt && (isTeacherOrAdmin || isGroupAdmin) && (
                            <div className="mt-3 pt-2 border-t border-amber-200/80 flex items-center justify-between">
                              <span className="text-[10px] font-bold text-amber-800">
                                {msg.thinkingAnswers?.length || 0} student response{(msg.thinkingAnswers?.length || 0) === 1 ? '' : 's'}
                              </span>
                              <button
                                onClick={() => setViewingThinkingMsg(msg)}
                                className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-all flex items-center gap-1"
                              >
                                <Eye size={12} /> Inspect Answers
                              </button>
                            </div>
                          )}

                          {/* Anonymous Question Answers & Submission */}
                          {isAnonymousPrompt && (
                            <div className="mt-3 pt-2 border-t border-purple-200/80 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-purple-800">
                                  Anonymous Responses ({msg.anonymousAnswers?.length || 0})
                                </span>
                                <button
                                  onClick={() => {
                                    setAnsweringMsg(msg);
                                    setPromptAnswerText('');
                                  }}
                                  className="px-2.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                                >
                                  Submit Anonymously
                                </button>
                              </div>

                              {(msg.anonymousAnswers?.length || 0) > 0 && (
                                <div className="space-y-1.5 mt-1.5 max-h-36 overflow-y-auto pr-1">
                                  {msg.anonymousAnswers?.map((ans, aIdx) => (
                                    <div key={aIdx} className="p-2 rounded-xl bg-white/80 border border-purple-150 text-[11px] text-slate-800">
                                      <p className="font-semibold text-purple-700 text-[9px] uppercase tracking-wider mb-0.5">
                                        Anonymous Peer #{aIdx + 1}
                                      </p>
                                      <p>{ans.answerText}</p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Bottom Composer */}
            <div className="p-4 bg-white border-t border-slate-200 space-y-3 shrink-0">
              {/* Replying-to Preview Bar */}
              {replyingToMessage && (
                <div className="flex items-center justify-between p-2 bg-indigo-50 border border-indigo-200 rounded-xl text-xs text-indigo-900">
                  <div className="flex items-center gap-2 truncate">
                    <Reply size={14} className="text-indigo-600 shrink-0" />
                    <span className="truncate">
                      Replying to <strong>@{replyingToMessage.senderName}</strong>: "{replyingToMessage.content.slice(0, 60)}..."
                    </span>
                  </div>
                  <button 
                    onClick={() => setReplyingToMessage(null)}
                    className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Attachment chip if file selected */}
              {attachedFile && (
                <div className="flex items-center gap-2 p-2 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 font-medium">
                  <FileText size={14} className="text-blue-600" />
                  <span className="truncate flex-1">{attachedFile.name} ({(attachedFile.size / 1024).toFixed(1)} KB)</span>
                  <button 
                    onClick={() => {
                      setAttachedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }} 
                    className="text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              {/* Action Toolbar: Mentions, Prompts, Polls, Forms */}
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Special Prompt Selector (ONLY Teachers, Leaders, Class Monitors) */}
                  {canPostSpecialPrompts && (
                    <>
                      <button
                        type="button"
                        onClick={() => setMessageType('TEXT')}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          messageType === 'TEXT' ? 'bg-blue-600 text-white shadow-2xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        Standard
                      </button>
                      <button
                        type="button"
                        onClick={() => setMessageType('THINKING_PROMPT')}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                          messageType === 'THINKING_PROMPT' ? 'bg-amber-600 text-white shadow-2xs' : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        <EyeOff size={11} /> Thinking Question
                      </button>
                      <button
                        type="button"
                        onClick={() => setMessageType('ANONYMOUS_PROMPT')}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                          messageType === 'ANONYMOUS_PROMPT' ? 'bg-purple-600 text-white shadow-2xs' : 'bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100'
                        }`}
                      >
                        <HelpCircle size={11} /> Anonymous Question
                      </button>
                    </>
                  )}

                  {/* Poll & Questionnaire creation triggers */}
                  {canCreatePolls && !isLockedForCurrentUser && (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsCreatePollModalOpen(true)}
                        className="px-2 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <BarChart2 size={11} /> Create Poll
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsCreateQuestionnaireModalOpen(true)}
                        className="px-2 py-1 bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <FileText size={11} /> Questionnaire
                      </button>
                    </>
                  )}

                  {/* Mentions quick picker button */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowMentionPicker(!showMentionPicker)}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <AtSign size={11} /> Mention
                    </button>

                    {showMentionPicker && (
                      <div className="absolute left-0 bottom-full mb-1.5 w-48 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-20 space-y-1 animate-scale-in max-h-48 overflow-y-auto">
                        {/* @all Option */}
                        <button
                          type="button"
                          onClick={() => handleInsertMention('@all')}
                          className="w-full text-left p-1.5 rounded-lg hover:bg-amber-50 text-xs font-bold text-amber-900 flex items-center justify-between cursor-pointer"
                        >
                          <span>@all (Notify Everyone)</span>
                        </button>
                        <div className="border-t border-slate-100 my-1" />
                        {groupMembers.map(m => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleInsertMention(`@${m.username}`)}
                            className="w-full text-left p-1.5 rounded-lg hover:bg-slate-50 text-xs text-slate-700 flex items-center justify-between cursor-pointer"
                          >
                            <span className="truncate">{m.name}</span>
                            <span className="text-[10px] text-slate-400">@{m.username}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {isLockedForCurrentUser && (
                  <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                    🔒 Messages locked by admins
                  </span>
                )}
              </div>

              {/* Rich Text Editor */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs focus-within:border-blue-500 transition-all">
                <CbtRichTextEditor
                  mode="STUDENT"
                  value={messageContent}
                  onChange={(val) => setMessageContent(val)}
                  placeholder={
                    activeGroup.isSuspended 
                      ? "Chat suspended by school administrator during exams" 
                      : isLockedForCurrentUser
                      ? "Group locked by admins. Only teachers, group leaders, and monitors can post."
                      : messageType === 'THINKING_PROMPT'
                      ? "Type a thinking question (Only instructors can view student answers)..."
                      : messageType === 'ANONYMOUS_PROMPT'
                      ? "Type an anonymous reflection prompt for students..."
                      : "Type your message, use @username or @all, paste YouTube video links, or enter math formulas..."
                  }
                  disabled={activeGroup.isSuspended || isLockedForCurrentUser || isSending}
                  minHeight="70px"
                />
              </div>

              {/* Bottom Actions Row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept=".pdf,.doc,.docx,.txt,.csv,.png,.jpg,.jpeg"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={activeGroup.isSuspended || isLockedForCurrentUser || isSending}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-xl font-semibold text-slate-700 cursor-pointer transition-colors disabled:opacity-40"
                    title="Attach document or worksheet (paste YouTube link for video)"
                  >
                    <Paperclip size={13} />
                    <span>Attach Document</span>
                  </button>

                  <span className="hidden sm:inline text-[10px] text-slate-400">
                    YouTube links render direct video player • LaTeX formulas supported
                  </span>
                </div>

                <button
                  onClick={handleSendMessage}
                  disabled={(!messageContent.trim() && !attachedFile) || activeGroup.isSuspended || isLockedForCurrentUser || isSending}
                  className="px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-all flex items-center gap-1.5"
                >
                  <Send size={13} />
                  {isSending ? 'Sending...' : 'Post Message'}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-slate-400 space-y-3">
            <Users size={40} className="opacity-30" />
            <h3 className="font-bold text-sm text-slate-700">Select or Create a Study Group</h3>
            <p className="text-xs max-w-sm">
              Collaborate with peers taking your subjects, discuss practice questions, and watch educational videos together!
            </p>
          </div>
        )}
      </div>

      {/* MODAL: ANSWER THINKING / ANONYMOUS PROMPT */}
      {answeringMsg && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-slate-100 animate-scale-in">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-white ${
                  answeringMsg.type === 'THINKING_PROMPT' ? 'bg-amber-600' : 'bg-purple-600'
                }`}>
                  {answeringMsg.type === 'THINKING_PROMPT' ? <EyeOff size={16} /> : <HelpCircle size={16} />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {answeringMsg.type === 'THINKING_PROMPT' ? 'Submit Thinking Answer' : 'Post Anonymous Response'}
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    {answeringMsg.type === 'THINKING_PROMPT' 
                      ? 'Private response: Only your teacher in charge can view this.' 
                      : 'Anonymous response: No one will know who submitted this.'}
                  </p>
                </div>
              </div>
              <button onClick={() => setAnsweringMsg(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800">
              <p className="font-bold text-[10px] uppercase text-slate-400 mb-1">Question Prompt:</p>
              <RichTextDisplay content={answeringMsg.content} />
            </div>

            <form onSubmit={handleSubmitAnswerToPrompt} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Your Answer *</label>
                <textarea
                  required
                  rows={4}
                  value={promptAnswerText}
                  onChange={(e) => setPromptAnswerText(e.target.value)}
                  placeholder="Type your explanation or reflection here..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAnsweringMsg(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAnswer || !promptAnswerText.trim()}
                  className={`px-5 py-2.5 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all ${
                    answeringMsg.type === 'THINKING_PROMPT' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-purple-600 hover:bg-purple-700'
                  }`}
                >
                  {isSubmittingAnswer ? 'Submitting...' : 'Submit Response'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: INSPECT THINKING ANSWERS (Instructor/Admin View) */}
      {viewingThinkingMsg && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-5 shadow-2xl border border-slate-100 animate-scale-in">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                  <EyeOff size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Student Thinking Answers</h3>
                  <p className="text-[10px] text-slate-400">Restricted view: Accessible only by instructors</p>
                </div>
              </div>
              <button onClick={() => setViewingThinkingMsg(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">✕</button>
            </div>

            <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl text-xs text-amber-950">
              <p className="font-bold text-[10px] uppercase text-amber-800 mb-0.5">Prompt Question:</p>
              <RichTextDisplay content={viewingThinkingMsg.content} />
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {(viewingThinkingMsg.thinkingAnswers || []).length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  No students have answered this thinking question yet.
                </div>
              ) : (
                viewingThinkingMsg.thinkingAnswers?.map((ans, idx) => (
                  <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-800">{ans.studentName}</span>
                      <span className="text-[10px] text-slate-400">{new Date(ans.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{ans.answerText}</p>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewingThinkingMsg(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREATE PRIVATE STUDY GROUP */}
      <CreatePrivateGroupModal
        isOpen={isCreatePrivateModalOpen}
        onClose={() => setIsCreatePrivateModalOpen(false)}
        offeredSubjects={offeredSubjects}
        token={token}
        user={user}
        onGroupCreated={(newGroup) => {
          setGroups(prev => [newGroup, ...prev]);
          handleSelectGroup(newGroup);
        }}
        addToast={addToast}
      />

      {/* MODAL: GROUP SETTINGS & MODERATION */}
      {activeGroup && (
        <GroupSettingsModal
          group={activeGroup}
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          token={token}
          onSettingsSaved={(updatedGroup) => {
            setActiveGroup(updatedGroup);
            setGroups(prev => prev.map(g => g.id === updatedGroup.id ? updatedGroup : g));
          }}
          addToast={addToast}
        />
      )}

      {/* MODAL: ASSIGN GROUP MOCK EXAM */}
      {activeGroup && (
        <CreateGroupMockExamModal
          isOpen={isCreateMockModalOpen}
          onClose={() => setIsCreateMockModalOpen(false)}
          activeGroup={activeGroup}
          offeredSubjects={offeredSubjects}
          token={token}
          onExamCreated={(newExam) => {
            fetchMessages(activeGroup.id);
          }}
          addToast={addToast}
        />
      )}

      {/* MODAL: TAKE MOCK EXAM DIRECTLY FROM CHAT */}
      {takingMockExamId && (
        <GroupMockExamTakerModal
          examId={takingMockExamId}
          isOpen={Boolean(takingMockExamId)}
          onClose={() => setTakingMockExamId(null)}
          token={token}
          addToast={addToast}
        />
      )}

      {/* MODAL: CREATE POLL */}
      {activeGroup && (
        <CreatePollModal
          isOpen={isCreatePollModalOpen}
          onClose={() => setIsCreatePollModalOpen(false)}
          groupId={activeGroup.id}
          token={token}
          onPollCreated={(newPollMsg) => {
            setMessages(prev => [...prev, newPollMsg]);
          }}
          addToast={addToast}
        />
      )}

      {/* MODAL: CREATE QUESTIONNAIRE */}
      {activeGroup && (
        <CreateQuestionnaireModal
          isOpen={isCreateQuestionnaireModalOpen}
          onClose={() => setIsCreateQuestionnaireModalOpen(false)}
          groupId={activeGroup.id}
          token={token}
          onQuestionnaireCreated={(newQuestMsg) => {
            setMessages(prev => [...prev, newQuestMsg]);
          }}
          addToast={addToast}
        />
      )}

      {/* MODAL: ANSWER QUESTIONNAIRE */}
      {answeringQuestionnaireMsg && (
        <AnswerQuestionnaireModal
          message={answeringQuestionnaireMsg}
          isOpen={Boolean(answeringQuestionnaireMsg)}
          onClose={() => setAnsweringQuestionnaireMsg(null)}
          token={token}
          onAnswerSubmitted={(updatedMsg) => {
            setMessages(prev => prev.map(m => m.id === updatedMsg.id ? updatedMsg : m));
          }}
          addToast={addToast}
        />
      )}

      {/* MODAL: POLL ANALYTICS */}
      {viewingPollAnalyticsMsg && (
        <PollAnalyticsModal
          message={viewingPollAnalyticsMsg}
          isOpen={Boolean(viewingPollAnalyticsMsg)}
          onClose={() => setViewingPollAnalyticsMsg(null)}
        />
      )}

      {/* MODAL: QUESTIONNAIRE ANALYTICS */}
      {viewingQuestionnaireAnalyticsMsg && (
        <QuestionnaireAnalyticsModal
          message={viewingQuestionnaireAnalyticsMsg}
          isOpen={Boolean(viewingQuestionnaireAnalyticsMsg)}
          onClose={() => setViewingQuestionnaireAnalyticsMsg(null)}
        />
      )}

      {/* MODAL: MOCK EXAM SUBMISSIONS & PERFORMANCE ANALYTICS */}
      {submissionsMockExamId && (
        <MockExamSubmissionsModal
          isOpen={Boolean(submissionsMockExamId)}
          onClose={() => setSubmissionsMockExamId(null)}
          mockExamId={submissionsMockExamId}
          token={token}
          user={user}
          onOpenEdit={(exam) => setEditingMockExam(exam)}
          addToast={addToast}
        />
      )}

      {/* MODAL: EDIT MOCK EXAM */}
      {editingMockExam && (
        <EditMockExamModal
          isOpen={Boolean(editingMockExam)}
          onClose={() => setEditingMockExam(null)}
          exam={editingMockExam}
          token={token}
          onExamUpdated={(updated) => {
            setEditingMockExam(null);
            if (activeGroup) fetchMessages(activeGroup.id);
          }}
          addToast={addToast}
        />
      )}

      {/* MODAL: STUDENT ATTEMPTS & REVIEW */}
      {studentAttemptsExam && (
        <StudentMockExamAttemptsModal
          isOpen={Boolean(studentAttemptsExam)}
          onClose={() => setStudentAttemptsExam(null)}
          mockExam={studentAttemptsExam}
          token={token}
          user={user}
          onStartPractice={(exam) => {
            setStudentAttemptsExam(null);
            setTakingMockExamId(exam.id);
          }}
          addToast={addToast}
        />
      )}
    </div>
  );
}
