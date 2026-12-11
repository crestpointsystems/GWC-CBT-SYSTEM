/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Lock, Unlock, Users, AtSign, BarChart2, 
  X, Save, AlertCircle, FileText
} from 'lucide-react';
import { StudyGroup } from '../../../types';

interface GroupSettingsModalProps {
  group: StudyGroup;
  isOpen: boolean;
  onClose: () => void;
  token: string | null;
  onSettingsSaved: (updatedGroup: StudyGroup) => void;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export function GroupSettingsModal({
  group,
  isOpen,
  onClose,
  token,
  onSettingsSaved,
  addToast
}: GroupSettingsModalProps) {
  const [description, setDescription] = useState(group.description || '');
  const [isLocked, setIsLocked] = useState(Boolean(group.isLocked));
  const [mentionAllPermission, setMentionAllPermission] = useState<'ALL' | 'ADMINS_ONLY'>(
    group.mentionAllPermission || 'ALL'
  );
  const [canCreatePolls, setCanCreatePolls] = useState<'ALL' | 'ADMINS_ONLY'>(
    group.canCreatePolls || 'ALL'
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setDescription(group.description || '');
    setIsLocked(Boolean(group.isLocked));
    setMentionAllPermission(group.mentionAllPermission || 'ALL');
    setCanCreatePolls(group.canCreatePolls || 'ALL');
  }, [group, isOpen]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const res = await fetch(`/api/study-groups/${group.id}/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          description: description.trim(),
          isLocked,
          mentionAllPermission,
          canCreatePolls
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save group settings');
      }

      const updated = await res.json();
      addToast('Group settings and moderation rules updated!', 'success');
      onSettingsSaved(updated);
      onClose();
    } catch (err: any) {
      addToast(err.message || 'Error updating settings', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-slate-100 animate-scale-in">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-bold">
              <ShieldCheck size={18} className="text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Group Moderation & Settings</h3>
              <p className="text-[10px] text-slate-400">Teacher & Monitor Administration</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {/* Lock Group messages toggle */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isLocked ? (
                  <Lock size={16} className="text-rose-600" />
                ) : (
                  <Unlock size={16} className="text-emerald-600" />
                )}
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Lock Group Messages</h4>
                  <p className="text-[10px] text-slate-500">
                    {isLocked 
                      ? 'Locked: Only teachers, leaders, & monitors can post' 
                      : 'Unlocked: All members can send messages'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLocked(!isLocked)}
                className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                  isLocked ? 'bg-rose-600 justify-end' : 'bg-slate-300 justify-start'
                }`}
              >
                <div className="bg-white w-4 h-4 rounded-full shadow-md" />
              </button>
            </div>
          </div>

          {/* Group Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Group Purpose & Description</label>
            <textarea
              rows={3}
              placeholder="Describe what this study group is for..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-indigo-600"
            />
          </div>

          {/* Mention All Permission */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
              <AtSign size={13} className="text-blue-600" />
              <span>@all Mention Permission</span>
            </label>
            <select
              value={mentionAllPermission}
              onChange={(e) => setMentionAllPermission(e.target.value as any)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-600"
            >
              <option value="ALL">Everyone can use @all</option>
              <option value="ADMINS_ONLY">Admins Only (Teachers, Leaders, Monitors)</option>
            </select>
          </div>

          {/* Poll Creation Permission */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
              <BarChart2 size={13} className="text-purple-600" />
              <span>Polls & Questionnaires Permission</span>
            </label>
            <select
              value={canCreatePolls}
              onChange={(e) => setCanCreatePolls(e.target.value as any)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-600"
            >
              <option value="ALL">All members can create polls & questionnaires</option>
              <option value="ADMINS_ONLY">Admins Only (Teachers, Leaders, Monitors)</option>
            </select>
          </div>

          <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-[10px] text-indigo-900 space-y-1">
            <p className="font-bold flex items-center gap-1">
              <AlertCircle size={12} /> Institutional Hierarchy
            </p>
            <p className="text-indigo-800 leading-normal">
              Changes take effect immediately across all connected students and moderators in #{group.name}.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all flex items-center gap-1.5"
            >
              <Save size={13} />
              {isSaving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
