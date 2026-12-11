/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Bell, Send, RefreshCw, Users, BookOpen } from 'lucide-react';
import DashboardLayout from '../../components/DashboardLayout';
import { useApp } from '../../store';
import { NotificationItem } from '../../types';

export default function StaffPortal() {
  const { user, token, classes = [], subjects = [], addToast, activeTab, setActiveTab } = useApp();
  const [announcements, setAnnouncements] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Compose state
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetType, setTargetType] = useState<'ALL' | 'ROLE' | 'CLASS' | 'SUBJECT'>('ALL');
  const [targetId, setTargetId] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (!['announcements', 'compose'].includes(activeTab)) {
      setActiveTab('announcements');
    }
  }, [activeTab]);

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
          .filter(n => !n.isRead && !(user?.id && Array.isArray(n.readBy) && n.readBy.includes(user.id)))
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

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      addToast('Announcement title and message are required', 'warning');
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
      setActiveTab('announcements');
      addToast('Announcement dispatched successfully!', 'success');
    } catch (err: any) {
      addToast(err.message || 'Error publishing announcement', 'error');
    } finally {
      setIsSending(false);
    }
  };

  const roleTitle = user?.role === 'LIBRARIAN' ? 'Library Noticeboard & Announcements' : 'Bursary & Accounts Noticeboard';

  const sidebarItems = [
    { id: 'announcements', label: 'Announcements Feed', icon: <Bell /> },
    { id: 'compose', label: 'Send Announcement', icon: <Send /> }
  ];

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
    return n.targetType;
  };

  return (
    <DashboardLayout sidebarItems={sidebarItems} activeTab={activeTab} onTabChange={setActiveTab}>
      <div className="p-8 max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{roleTitle}</h2>
            <p className="text-xs text-slate-500 font-medium">
              Post institutional updates and review notifications across classes and roles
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
          </div>
        </div>

        {activeTab === 'compose' ? (
          <form onSubmit={handleSend} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">Announcement Title *</label>
              <input
                required
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder={
                  user?.role === 'LIBRARIAN'
                    ? 'e.g. Overdue Textbook Return Reminder'
                    : 'e.g. Termly Tuition & Exam Clearance Notice'
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Target Audience</label>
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

              {targetType === 'ROLE' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Select Role</label>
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
                </div>
              )}

              {targetType === 'CLASS' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Select Class</label>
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
                </div>
              )}

              {targetType === 'SUBJECT' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Select Subject</label>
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
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">Message *</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Write your announcement..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-600 resize-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('announcements')}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSending}
                className="px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Send size={13} /> {isSending ? 'Sending...' : 'Dispatch Announcement'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            {isLoading ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-400">
                Loading announcements...
              </div>
            ) : announcements.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 space-y-2">
                <Bell size={28} className="mx-auto opacity-30" />
                <p className="text-xs font-bold text-slate-700">No announcements yet</p>
              </div>
            ) : (
              announcements.map(n => (
                <div key={n.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-start gap-3">
                  <div className="p-2.5 bg-blue-50 border border-blue-100 rounded-xl shrink-0">
                    {n.targetType === 'SUBJECT' ? (
                      <BookOpen size={16} className="text-blue-600" />
                    ) : n.targetType === 'CLASS' ? (
                      <Users size={16} className="text-blue-600" />
                    ) : (
                      <Bell size={16} className="text-blue-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-sm text-slate-900">{n.title}</h4>
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 text-slate-600">
                        {getTargetLabel(n)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">{n.message}</p>
                    <p className="text-[11px] text-slate-400">
                      From <b className="text-slate-600">{n.senderName}</b> ({n.senderRole}) •{' '}
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
