/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Bell, Trash2, X, MessageSquare, BookOpen, Users, ShieldAlert, Send, Plus, Edit3, Check
} from 'lucide-react';
import { useApp } from '../../store';
import { NotificationItem } from '../../types';

interface NotificationsModalProps {
  token: string | null;
  isOpen: boolean;
  onClose: () => void;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  onUnreadCountChange?: (unreadCount: number) => void;
}

export default function NotificationsModal({
  token,
  isOpen,
  onClose,
  addToast,
  onUnreadCountChange
}: NotificationsModalProps) {
  const { user, classes = [], subjects = [] } = useApp();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'INBOX' | 'COMPOSE'>('INBOX');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [monitorClassId, setMonitorClassId] = useState<string | null>(null);
  const [isActiveMonitor, setIsActiveMonitor] = useState(false);

  // Compose state
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetType, setTargetType] = useState<'ALL' | 'ROLE' | 'CLASS' | 'SUBJECT' | 'GROUP'>('ALL');
  const [targetId, setTargetId] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Admin inline edit & delete state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [editTargetType, setEditTargetType] = useState<'ALL' | 'ROLE' | 'CLASS' | 'SUBJECT' | 'GROUP'>('ALL');
  const [editTargetId, setEditTargetId] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  const isAdmin = user?.role === 'ADMIN';
  const isTeacher = user?.role === 'TEACHER';
  const isStaffBroadcaster = user?.role === 'LIBRARIAN' || user?.role === 'ACCOUNTANT';
  const canSend = isAdmin || isTeacher || isStaffBroadcaster || isActiveMonitor;

  const isItemRead = (n: NotificationItem) =>
    Boolean(n.isRead || (user?.id && Array.isArray(n.readBy) && n.readBy.includes(user.id)));

  useEffect(() => {
    if (!isOpen || !token || user?.role !== 'STUDENT') {
      if (user?.role !== 'STUDENT') {
        setIsActiveMonitor(false);
        setMonitorClassId(null);
      }
      return;
    }

    let cancelled = false;
    fetch('/api/class-monitors/my-status', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (cancelled || !data) return;
        const active = (data.monitors || []).find(
          (m: any) => m.permissions?.canCreateAnnouncements !== false
        );
        if (active) {
          setIsActiveMonitor(true);
          setMonitorClassId(active.classId || user?.classId || null);
        } else {
          setIsActiveMonitor(false);
          setMonitorClassId(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsActiveMonitor(false);
          setMonitorClassId(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, token, user?.role, user?.classId]);

  const fetchNotifications = async () => {
    if (!token) return;
    try {
      setIsLoading(true);
      const res = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data: NotificationItem[] = await res.json();
        const unreadIds = data.filter(n => !isItemRead(n)).map(n => n.id);

        // Immediately mark all opened & viewed announcements as read in local state and persist to DB
        const normalized = data.map(n => ({
          ...n,
          isRead: true,
          readBy: user?.id
            ? Array.from(new Set([...(Array.isArray(n.readBy) ? n.readBy : []), user.id]))
            : (Array.isArray(n.readBy) ? n.readBy : [])
        }));
        setNotifications(normalized);
        onUnreadCountChange?.(0);

        if (unreadIds.length > 0) {
          fetch('/api/notifications/read-all', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ ids: unreadIds })
          }).catch(err => console.error('Failed to persist read notifications', err));
        }
      }
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setEditingId(null);
      setConfirmDeleteId(null);
      fetchNotifications();
    }
  }, [isOpen, token]);

  // Adjust default compose audience when opening COMPOSE tab for Teachers / Class Monitors
  useEffect(() => {
    if (activeTab === 'COMPOSE') {
      if (!isAdmin && !isStaffBroadcaster && (targetType === 'ALL' || targetType === 'ROLE')) {
        setTargetType('CLASS');
        setTargetId(monitorClassId || classes[0]?.id || '');
      }
    }
  }, [activeTab, isAdmin, isStaffBroadcaster, monitorClassId]);

  const handleMarkAsRead = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications(prev => {
          const updated = prev.map(n =>
            n.id === id
              ? {
                  ...n,
                  isRead: true,
                  readBy: user?.id
                    ? Array.from(new Set([...(Array.isArray(n.readBy) ? n.readBy : []), user.id]))
                    : n.readBy
                }
              : n
          );
          onUnreadCountChange?.(updated.filter(n => !isItemRead(n)).length);
          return updated;
        });
      }
    } catch (err) {
      console.error('Failed to mark notification read', err);
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      addToast('Notification title and message are required', 'warning');
      return;
    }

    if ((targetType === 'CLASS' || targetType === 'SUBJECT' || targetType === 'ROLE') && !targetId) {
      addToast(`Please select a target ${targetType.toLowerCase()}`, 'warning');
      return;
    }

    try {
      setIsSending(true);
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          targetType,
          targetId: targetType === 'ALL' ? undefined : (targetId || undefined)
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to dispatch notification');
      }

      const sentItem = await res.json();
      addToast('Announcement dispatched successfully!', 'success');
      setNotifications(prev => [{ ...sentItem, isRead: true }, ...prev]);
      setTitle('');
      setMessage('');
      setActiveTab('INBOX');
    } catch (err: any) {
      addToast(err.message || 'Error dispatching announcement', 'error');
    } finally {
      setIsSending(false);
    }
  };

  const startEditing = (n: NotificationItem) => {
    setConfirmDeleteId(null);
    setEditingId(n.id);
    setEditTitle(n.title);
    setEditMessage(n.message);
    setEditTargetType((n.targetType as any) || 'ALL');
    setEditTargetId(n.targetId || '');
  };

  const handleSaveEdit = async (id: string) => {
    if (!editTitle.trim() || !editMessage.trim()) {
      addToast('Title and message cannot be empty', 'warning');
      return;
    }
    if ((editTargetType === 'CLASS' || editTargetType === 'SUBJECT' || editTargetType === 'ROLE') && !editTargetId) {
      addToast(`Please select a target ${editTargetType.toLowerCase()}`, 'warning');
      return;
    }

    try {
      setIsSavingEdit(true);
      const res = await fetch(`/api/notifications/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: editTitle.trim(),
          message: editMessage.trim(),
          targetType: editTargetType,
          targetId: editTargetType === 'ALL' ? undefined : (editTargetId || undefined)
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to update announcement');
      }

      const updated = await res.json();
      setNotifications(prev => prev.map(n => (n.id === id ? { ...updated, isRead: true } : n)));
      setEditingId(null);
      addToast('Announcement updated successfully', 'success');
    } catch (err: any) {
      addToast(err.message || 'Error updating announcement', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteNotification = async (id: string) => {
    try {
      setIsDeletingId(id);
      const res = await fetch(`/api/notifications/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to delete announcement');
      }

      setNotifications(prev => {
        const remaining = prev.filter(n => n.id !== id);
        onUnreadCountChange?.(remaining.filter(n => !isItemRead(n)).length);
        return remaining;
      });
      setConfirmDeleteId(null);
      addToast('Announcement deleted permanently', 'success');
    } catch (err: any) {
      addToast(err.message || 'Error deleting announcement', 'error');
    } finally {
      setIsDeletingId(null);
    }
  };

  const getIcon = (type?: string) => {
    switch (type) {
      case 'INQUIRY_ANSWERED':
      case 'INQUIRY_RECEIVED':
        return <MessageSquare size={16} className="text-blue-600" />;
      case 'MOCK_EXAM_SET':
        return <BookOpen size={16} className="text-emerald-600" />;
      case 'GROUP_SUSPENDED':
      case 'GROUP_RESUMED':
        return <ShieldAlert size={16} className="text-rose-600" />;
      case 'MONITOR_ASSIGNED':
        return <Users size={16} className="text-amber-600" />;
      default:
        return <Bell size={16} className="text-slate-600" />;
    }
  };

  const getRoleBadgeClass = (role?: string) => {
    switch (String(role || '').toUpperCase()) {
      case 'ADMIN':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'TEACHER':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'CLASS_MONITOR':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'LIBRARIAN':
        return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'ACCOUNTANT':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  const getRoleLabel = (role?: string) => {
    switch (String(role || '').toUpperCase()) {
      case 'CLASS_MONITOR':
        return 'CLASS MONITOR';
      default:
        return String(role || 'SYSTEM').toUpperCase();
    }
  };

  const getTargetLabel = (n: NotificationItem) => {
    if (n.targetType === 'ALL') return 'All School';
    if (n.targetType === 'ROLE') return `Role: ${n.targetId || 'All'}`;
    if (n.targetType === 'CLASS') {
      const cls = classes.find(c => c.id === n.targetId);
      return `Class: ${cls ? cls.name : n.targetId || 'Selected'}`;
    }
    if (n.targetType === 'SUBJECT') {
      const subj = subjects.find(s => s.id === n.targetId);
      return `Subject: ${subj ? subj.name : n.targetId || 'Selected'}`;
    }
    if (n.targetType === 'GROUP') return 'Study Group';
    return n.targetType;
  };

  if (!isOpen) return null;

  const visibleNotifications = roleFilter === 'ALL'
    ? notifications
    : notifications.filter(n => String(n.senderRole || '').toUpperCase() === roleFilter);

  const unreadTotal = notifications.filter(n => !isItemRead(n)).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-slate-100 animate-scale-in">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Bell size={16} />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Notifications & Announcements</h3>
              <p className="text-[10px] text-slate-400">
                {isAdmin ? 'Full School Feed • Admin Edit & Moderation Enabled' : 'Institutional Activity & Real-time Alerts'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canSend && (
              <div className="flex bg-slate-100 p-0.5 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveTab('INBOX')}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                    activeTab === 'INBOX' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Inbox ({notifications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('COMPOSE')}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                    activeTab === 'COMPOSE' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Plus size={12} /> Send Alert
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Admin / Inbox Filter Strip */}
        {activeTab === 'INBOX' && isAdmin && notifications.length > 0 && (
          <div className="px-5 py-2.5 bg-slate-50/80 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto text-[11px] font-bold">
            <span className="text-slate-400 mr-1 shrink-0">Sender:</span>
            {[
              { id: 'ALL', label: 'All' },
              { id: 'ADMIN', label: 'Admin' },
              { id: 'TEACHER', label: 'Teachers' },
              { id: 'CLASS_MONITOR', label: 'Class Monitors' },
              { id: 'LIBRARIAN', label: 'Librarian' },
              { id: 'ACCOUNTANT', label: 'Accountant' }
            ].map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRoleFilter(opt.id)}
                className={`px-2.5 py-1 rounded-lg border transition-all cursor-pointer shrink-0 ${
                  roleFilter === opt.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* Tab Body: INBOX */}
        {activeTab === 'INBOX' ? (
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {isLoading ? (
              <div className="p-8 text-center text-xs text-slate-400">Loading notifications...</div>
            ) : visibleNotifications.length === 0 ? (
              <div className="p-12 text-center text-slate-400 space-y-2">
                <Bell size={32} className="mx-auto opacity-30" />
                <p className="text-xs font-bold text-slate-700">No announcements found</p>
                <p className="text-[11px]">You're all caught up with your academic updates and alerts.</p>
              </div>
            ) : (
              visibleNotifications.map(n => {
                const read = isItemRead(n);
                const isEditing = editingId === n.id;
                const isConfirmingDelete = confirmDeleteId === n.id;

                return (
                  <div
                    key={n.id}
                    onClick={() => !read && !isEditing && handleMarkAsRead(n.id)}
                    className={`p-4 rounded-2xl border transition-all flex items-start gap-3 ${
                      read
                        ? 'bg-slate-50/70 border-slate-200 text-slate-700'
                        : 'bg-blue-50/50 border-blue-200 text-slate-900 shadow-xs cursor-pointer'
                    }`}
                  >
                    <div className="p-2 bg-white rounded-xl border border-slate-100 shadow-2xs shrink-0 mt-0.5">
                      {getIcon(n.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <div className="space-y-2.5" onClick={e => e.stopPropagation()}>
                          <input
                            type="text"
                            value={editTitle}
                            onChange={e => setEditTitle(e.target.value)}
                            placeholder="Announcement title"
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold outline-none focus:border-blue-600"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={editTargetType}
                              onChange={e => {
                                const val = e.target.value as any;
                                setEditTargetType(val);
                                setEditTargetId(val === 'ROLE' ? 'STUDENT' : '');
                              }}
                              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold outline-none focus:border-blue-600"
                            >
                              <option value="ALL">Entire School (All Users)</option>
                              <option value="ROLE">Specific Role</option>
                              <option value="CLASS">Specific Class</option>
                              <option value="SUBJECT">Specific Subject</option>
                              {editTargetType === 'GROUP' && <option value="GROUP">Study Group</option>}
                            </select>
                            {editTargetType === 'CLASS' && (
                              <select
                                value={editTargetId}
                                onChange={e => setEditTargetId(e.target.value)}
                                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold outline-none focus:border-blue-600"
                              >
                                <option value="">Choose Class...</option>
                                {classes.map(c => (
                                  <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                              </select>
                            )}
                            {editTargetType === 'SUBJECT' && (
                              <select
                                value={editTargetId}
                                onChange={e => setEditTargetId(e.target.value)}
                                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold outline-none focus:border-blue-600"
                              >
                                <option value="">Choose Subject...</option>
                                {subjects.map(s => (
                                  <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                                ))}
                              </select>
                            )}
                            {editTargetType === 'ROLE' && (
                              <select
                                value={editTargetId}
                                onChange={e => setEditTargetId(e.target.value)}
                                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold outline-none focus:border-blue-600"
                              >
                                <option value="STUDENT">All Students</option>
                                <option value="TEACHER">All Teachers</option>
                                <option value="CLASS_MONITOR">All Class Monitors</option>
                                <option value="LIBRARIAN">Librarians</option>
                                <option value="ACCOUNTANT">Accountants</option>
                              </select>
                            )}
                          </div>
                          <textarea
                            rows={3}
                            value={editMessage}
                            onChange={e => setEditMessage(e.target.value)}
                            className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs outline-none focus:border-blue-600 resize-none"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-lg cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={isSavingEdit}
                              onClick={() => handleSaveEdit(n.id)}
                              className="px-3 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg flex items-center gap-1 cursor-pointer"
                            >
                              <Check size={12} />
                              {isSavingEdit ? 'Saving...' : 'Save Changes'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h4 className="font-bold text-xs text-slate-900">{n.title}</h4>
                                <span className={`px-1.5 py-0.5 text-[9px] font-extrabold rounded border ${getRoleBadgeClass(n.senderRole)}`}>
                                  {getRoleLabel(n.senderRole)}
                                </span>
                                <span className="px-1.5 py-0.5 text-[9px] font-semibold rounded bg-slate-100 text-slate-600">
                                  {getTargetLabel(n)}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                              {!read && (
                                <span className="w-2 h-2 rounded-full bg-blue-600 mr-1" title="Unread" />
                              )}
                              {isAdmin && !isConfirmingDelete && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => startEditing(n)}
                                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                    title="Edit announcement"
                                  >
                                    <Edit3 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(n.id)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                    title="Delete announcement"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </>
                              )}
                              {isAdmin && isConfirmingDelete && (
                                <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-2 py-0.5">
                                  <button
                                    type="button"
                                    disabled={isDeletingId === n.id}
                                    onClick={() => handleDeleteNotification(n.id)}
                                    className="text-[10px] font-bold text-rose-700 hover:text-rose-900 cursor-pointer"
                                  >
                                    {isDeletingId === n.id ? 'Deleting...' : 'Delete'}
                                  </button>
                                  <span className="text-slate-300">|</span>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-[10px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed whitespace-pre-wrap">{n.message}</p>
                          <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2">
                            <span>
                              From: <b className="text-slate-600">{n.senderName}</b> ({getRoleLabel(n.senderRole)})
                            </span>
                            <span>
                              {new Date(n.createdAt).toLocaleDateString()}{' '}
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* Tab Body: COMPOSE */
          <form onSubmit={handleSendNotification} className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">Notification Title *</label>
              <input
                required
                type="text"
                placeholder="e.g. Exam Timetable Released, Library Book Due Notice, Fees Update"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Target Audience</label>
                <select
                  value={targetType}
                  onChange={(e) => {
                    const nextType = e.target.value as any;
                    setTargetType(nextType);
                    if (nextType === 'ROLE') {
                      setTargetId('STUDENT');
                    } else if (nextType === 'CLASS') {
                      setTargetId(monitorClassId || classes[0]?.id || '');
                    } else if (nextType === 'SUBJECT') {
                      setTargetId(subjects[0]?.id || '');
                    } else {
                      setTargetId('');
                    }
                  }}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
                >
                  {(isAdmin || isStaffBroadcaster) && <option value="ALL">Entire School (All Users)</option>}
                  {(isAdmin || isStaffBroadcaster) && <option value="ROLE">Specific Role</option>}
                  <option value="CLASS">Specific Class</option>
                  <option value="SUBJECT">Specific Subject</option>
                </select>
              </div>

              {targetType === 'CLASS' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Select Class</label>
                  <select
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
                  >
                    <option value="">Choose Class...</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {targetType === 'SUBJECT' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Select Subject</label>
                  <select
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
                  >
                    <option value="">Choose Subject...</option>
                    {subjects.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                    ))}
                  </select>
                </div>
              )}

              {targetType === 'ROLE' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Select Role</label>
                  <select
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
                  >
                    <option value="STUDENT">All Students</option>
                    <option value="TEACHER">All Teachers</option>
                    <option value="CLASS_MONITOR">All Class Monitors</option>
                    <option value="LIBRARIAN">Librarians</option>
                    <option value="ACCOUNTANT">Accountants</option>
                  </select>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">Message Body *</label>
              <textarea
                required
                rows={4}
                placeholder="Write your announcement details..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-600 resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('INBOX')}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSending || !title.trim() || !message.trim()}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-sm cursor-pointer transition-all flex items-center gap-1.5"
              >
                <Send size={13} />
                {isSending ? 'Sending...' : 'Dispatch Announcement'}
              </button>
            </div>
          </form>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50 rounded-b-3xl">
          <span className="text-[11px] text-slate-500 font-medium">
            {unreadTotal === 0 ? 'All announcements read' : `${unreadTotal} unread updates`}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-xl cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
