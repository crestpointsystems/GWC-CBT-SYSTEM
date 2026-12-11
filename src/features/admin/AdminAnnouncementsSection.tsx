/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Bell, Plus, Search, Edit3, Trash2, Check, Send, RefreshCw, Users, BookOpen, ShieldAlert, MessageSquare
} from 'lucide-react';
import { NotificationItem } from '../../types';

interface AdminAnnouncementsSectionProps {
  token: string | null;
  userId?: string;
  classes: Array<{ id: string; name: string }>;
  subjects: Array<{ id: string; name: string; code?: string }>;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export default function AdminAnnouncementsSection({
  token,
  userId,
  classes,
  subjects,
  addToast
}: AdminAnnouncementsSectionProps) {
  const [announcements, setAnnouncements] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Compose new announcement
  const [isComposing, setIsComposing] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetType, setTargetType] = useState<'ALL' | 'ROLE' | 'CLASS' | 'SUBJECT'>('ALL');
  const [targetId, setTargetId] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Edit existing announcement
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editMessage, setEditMessage] = useState('');
  const [editTargetType, setEditTargetType] = useState<'ALL' | 'ROLE' | 'CLASS' | 'SUBJECT' | 'GROUP'>('ALL');
  const [editTargetId, setEditTargetId] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Inline delete confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  const fetchAnnouncements = async () => {
    if (!token) return;
    try {
      setIsLoading(true);
      const res = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data: NotificationItem[] = await res.json();
        const unreadIds = data
          .filter(n => !n.isRead && !(userId && Array.isArray(n.readBy) && n.readBy.includes(userId)))
          .map(n => n.id);

        setAnnouncements(data.map(n => ({ ...n, isRead: true })));

        if (unreadIds.length > 0) {
          fetch('/api/notifications/read-all', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ ids: unreadIds })
          }).catch(() => {});
        }
      }
    } catch {
      addToast('Failed to load announcements', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, [token]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      addToast('Title and message are required', 'warning');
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
        throw new Error(err.error || 'Failed to publish announcement');
      }
      const created = await res.json();
      setAnnouncements(prev => [{ ...created, isRead: true }, ...prev]);
      setTitle('');
      setMessage('');
      setTargetType('ALL');
      setTargetId('');
      setIsComposing(false);
      addToast('Announcement published successfully!', 'success');
    } catch (err: any) {
      addToast(err.message || 'Failed to publish announcement', 'error');
    } finally {
      setIsSending(false);
    }
  };

  const startEdit = (n: NotificationItem) => {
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
      setAnnouncements(prev => prev.map(n => (n.id === id ? { ...updated, isRead: true } : n)));
      setEditingId(null);
      addToast('Announcement updated successfully', 'success');
    } catch (err: any) {
      addToast(err.message || 'Error updating announcement', 'error');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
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
      setAnnouncements(prev => prev.filter(n => n.id !== id));
      setConfirmDeleteId(null);
      addToast('Announcement deleted permanently', 'success');
    } catch (err: any) {
      addToast(err.message || 'Error deleting announcement', 'error');
    } finally {
      setIsDeletingId(null);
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
        return <Bell size={16} className="text-blue-600" />;
    }
  };

  const filtered = announcements.filter(n => {
    const matchesRole = roleFilter === 'ALL' || String(n.senderRole || '').toUpperCase() === roleFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      n.title.toLowerCase().includes(q) ||
      n.message.toLowerCase().includes(q) ||
      n.senderName.toLowerCase().includes(q);
    return matchesRole && matchesQuery;
  });

  return (
    <div className="p-8 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Institutional Announcements & Notices</h2>
          <p className="text-xs text-slate-500 font-medium">
            View, edit, or delete announcements posted by Admin, Teachers, Class Monitors, Librarians, and Accountants
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchAnnouncements}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => setIsComposing(prev => !prev)}
            className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus size={14} /> {isComposing ? 'Close Composer' : 'Post Announcement'}
          </button>
        </div>
      </div>

      {/* Compose Box */}
      {isComposing && (
        <form onSubmit={handleCreate} className="bg-white border border-blue-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Broadcast New School Announcement</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-1 space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase">Title *</label>
              <input
                required
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Announcement headline"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-600 uppercase">Target Audience</label>
              <select
                value={targetType}
                onChange={e => {
                  const val = e.target.value as any;
                  setTargetType(val);
                  if (val === 'ROLE') setTargetId('STUDENT');
                  else if (val === 'CLASS') setTargetId(classes[0]?.id || '');
                  else if (val === 'SUBJECT') setTargetId(subjects[0]?.id || '');
                  else setTargetId('');
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
              >
                <option value="ALL">Entire School (All Users)</option>
                <option value="ROLE">Specific Role</option>
                <option value="CLASS">Specific Class</option>
                <option value="SUBJECT">Specific Subject</option>
              </select>
            </div>
            {targetType !== 'ALL' && (
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 uppercase">Target Selection</label>
                {targetType === 'ROLE' && (
                  <select
                    value={targetId}
                    onChange={e => setTargetId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
                  >
                    <option value="STUDENT">All Students</option>
                    <option value="TEACHER">All Teachers</option>
                    <option value="CLASS_MONITOR">All Class Monitors</option>
                    <option value="LIBRARIAN">Librarians</option>
                    <option value="ACCOUNTANT">Accountants</option>
                  </select>
                )}
                {targetType === 'CLASS' && (
                  <select
                    value={targetId}
                    onChange={e => setTargetId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
                  >
                    <option value="">Choose Class...</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                )}
                {targetType === 'SUBJECT' && (
                  <select
                    value={targetId}
                    onChange={e => setTargetId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
                  >
                    <option value="">Choose Subject...</option>
                    {subjects.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 uppercase">Message *</label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Write announcement details..."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-600 resize-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsComposing(false)}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSending}
              className="px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Send size={13} /> {isSending ? 'Publishing...' : 'Publish Announcement'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Sender Role Filter */}
      <div className="bg-white p-4 border border-slate-200 rounded-2xl flex flex-wrap gap-3 items-center justify-between">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by title, message, or sender name..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-600"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap text-xs font-bold">
          {[
            { id: 'ALL', label: 'All Sources' },
            { id: 'ADMIN', label: 'Admin' },
            { id: 'TEACHER', label: 'Teacher' },
            { id: 'CLASS_MONITOR', label: 'Class Monitor' },
            { id: 'LIBRARIAN', label: 'Librarian' },
            { id: 'ACCOUNTANT', label: 'Accountant' }
          ].map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRoleFilter(opt.id)}
              className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                roleFilter === opt.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Announcements List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-400">
            Loading announcements...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 space-y-2">
            <Bell size={28} className="mx-auto opacity-30" />
            <p className="text-xs font-bold text-slate-700">No announcements match this filter</p>
          </div>
        ) : (
          filtered.map(n => {
            const isEditing = editingId === n.id;
            const isConfirmingDelete = confirmDeleteId === n.id;
            const roleLabel = String(n.senderRole || 'SYSTEM').replace('_', ' ');

            return (
              <div
                key={n.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={e => setEditTitle(e.target.value)}
                        className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-blue-600"
                      />
                      <select
                        value={editTargetType}
                        onChange={e => {
                          const val = e.target.value as any;
                          setEditTargetType(val);
                          setEditTargetId(val === 'ROLE' ? 'STUDENT' : '');
                        }}
                        className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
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
                          className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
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
                          className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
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
                          className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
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
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-600 resize-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isSavingEdit}
                        onClick={() => handleSaveEdit(n.id)}
                        className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check size={13} /> {isSavingEdit ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="p-2.5 bg-blue-50/70 border border-blue-100 rounded-xl shrink-0">
                        {getIcon(n.type)}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-sm text-slate-900">{n.title}</h4>
                          <span className={`px-2 py-0.5 text-[10px] font-extrabold rounded-full border ${getRoleBadgeClass(n.senderRole)}`}>
                            {roleLabel}
                          </span>
                          <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-slate-100 text-slate-600">
                            {getTargetLabel(n)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">{n.message}</p>
                        <p className="text-[11px] text-slate-400">
                          Posted by <b className="text-slate-600">{n.senderName}</b> •{' '}
                          {new Date(n.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isConfirmingDelete ? (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(n)}
                            className="px-2.5 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 size={12} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(n.id)}
                            className="px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </>
                      ) : (
                        <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-xl">
                          <button
                            type="button"
                            disabled={isDeletingId === n.id}
                            onClick={() => handleDelete(n.id)}
                            className="text-xs font-bold text-rose-700 hover:text-rose-900 cursor-pointer"
                          >
                            {isDeletingId === n.id ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                          <span className="text-slate-300">|</span>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
