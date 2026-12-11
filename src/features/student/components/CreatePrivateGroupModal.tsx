/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Users, UserPlus, Check, X, BookOpen, ShieldCheck, 
  Search, AlertCircle, Sparkles
} from 'lucide-react';
import { StudyGroup } from '../../../types';

interface ClassmateItem {
  id: string;
  name: string;
  username: string;
  armId?: string;
}

interface CreatePrivateGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  offeredSubjects: Array<{ 
    subjectId: string; 
    subjectName: string; 
    subjectCode?: string;
    classId?: string;
    className?: string;
    assignedTeacherId?: string;
    assignedTeacherName?: string;
  }>;
  token: string | null;
  user?: any;
  onGroupCreated: (newGroup: StudyGroup) => void;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export function CreatePrivateGroupModal({
  isOpen,
  onClose,
  offeredSubjects = [],
  token,
  user,
  onGroupCreated,
  addToast
}: CreatePrivateGroupModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [classmates, setClassmates] = useState<ClassmateItem[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [classmateSearch, setClassmateSearch] = useState('');
  const [isLoadingClassmates, setIsLoadingClassmates] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Extract unique classes offered
  const availableClasses = Array.from(
    new Map(
      offeredSubjects
        .filter(s => s.classId && s.className)
        .map(s => [s.classId!, { classId: s.classId!, className: s.className! }])
    ).values()
  );

  const [selectedClassId, setSelectedClassId] = useState<string>('');

  useEffect(() => {
    if (availableClasses.length > 0 && !selectedClassId) {
      setSelectedClassId(availableClasses[0].classId);
    }
  }, [availableClasses, selectedClassId]);

  // Filter offered subjects by selected class if a class filter is active
  const filteredOfferedSubjects = selectedClassId
    ? offeredSubjects.filter(s => !s.classId || s.classId === selectedClassId)
    : offeredSubjects;

  useEffect(() => {
    if (!isOpen || !token) return;

    const fetchClassmates = async () => {
      try {
        setIsLoadingClassmates(true);
        const res = await fetch('/api/study-groups/classmates', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setClassmates(data.classmates || []);
        }
      } catch (err) {
        console.error('Failed to load classmates', err);
      } finally {
        setIsLoadingClassmates(false);
      }
    };

    fetchClassmates();
  }, [isOpen, token]);

  if (!isOpen) return null;

  const handleToggleSubject = (sId: string) => {
    setSelectedSubjectIds(prev => 
      prev.includes(sId) ? prev.filter(id => id !== sId) : [...prev, sId]
    );
  };

  const handleToggleClassmate = (cId: string) => {
    setSelectedStudentIds(prev => 
      prev.includes(cId) ? prev.filter(id => id !== cId) : [...prev, cId]
    );
  };

  const filteredClassmates = classmates.filter(c => 
    c.name.toLowerCase().includes(classmateSearch.toLowerCase()) ||
    c.username.toLowerCase().includes(classmateSearch.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast('Please enter a group name', 'warning');
      return;
    }

    if (selectedSubjectIds.length === 0) {
      addToast('Please select at least one subject to study', 'warning');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch('/api/study-groups', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          classId: selectedClassId || undefined,
          subjectIds: selectedSubjectIds,
          invitedStudentIds: selectedStudentIds
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to create study group');
      }

      const created = await res.json();
      addToast(`Private Study Group "${created.name}" created! Subject teachers auto-assigned as group admins.`, 'success');
      onGroupCreated(created);
      onClose();
    } catch (err: any) {
      addToast(err.message || 'Error creating private study group', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 my-auto animate-scale-in">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold">
              <Users size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Create Private Study Group</h3>
              <p className="text-[10px] text-slate-400">Custom peers & subject teacher collaboration</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Group Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Group Name *</label>
            <input
              required
              type="text"
              placeholder="Name whatever you want (e.g. Master Minds, Physics Pioneers)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-600"
            />
          </div>

          {/* Group Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">Group Purpose / Description</label>
            <textarea
              rows={2}
              placeholder="What are the goals of this private peer group?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-indigo-600"
            />
          </div>

          {/* Target Class Selection (if multiple classes exist) */}
          {availableClasses.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Class Category</label>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-600"
              >
                <option value="">All Classes</option>
                {availableClasses.map(c => (
                  <option key={c.classId} value={c.classId}>
                    {c.className}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Subjects Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 block">
                Choose Subjects to Study * ({selectedSubjectIds.length} chosen)
              </label>
            </div>
            <p className="text-[11px] text-slate-400">
              Assigned teachers for these subjects will automatically become group admins alongside you.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
              {filteredOfferedSubjects.map(s => {
                const isChecked = selectedSubjectIds.includes(s.subjectId);
                return (
                  <label
                    key={`${s.classId || ''}-${s.subjectId}`}
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-center gap-2 transition-all ${
                      isChecked 
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-950 font-bold' 
                        : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleSubject(s.subjectId)}
                      className="rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="truncate flex-1 min-w-0">
                      <p className="truncate font-semibold">{s.subjectName}</p>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        {s.className && (
                          <span className="text-[9px] bg-slate-200/80 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                            Class: {s.className}
                          </span>
                        )}
                        {s.assignedTeacherName && (
                          <span className="text-[9px] text-slate-400 font-normal truncate">
                            Teacher: {s.assignedTeacherName}
                          </span>
                        )}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Invite Classmates Selection */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 block">
                Invite Classmates ({selectedStudentIds.length} selected)
              </label>
              {selectedStudentIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedStudentIds([])}
                  className="text-[10px] text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search classmate name or username..."
                value={classmateSearch}
                onChange={(e) => setClassmateSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-indigo-600"
              />
            </div>

            <div className="max-h-44 overflow-y-auto space-y-1 p-1 border border-slate-100 rounded-xl bg-slate-50/40">
              {isLoadingClassmates ? (
                <p className="p-4 text-center text-xs text-slate-400">Loading classmates...</p>
              ) : filteredClassmates.length === 0 ? (
                <p className="p-4 text-center text-xs text-slate-400">No classmates found.</p>
              ) : (
                filteredClassmates.map(c => {
                  const isInvited = selectedStudentIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className={`flex items-center justify-between p-2 rounded-xl border cursor-pointer transition-all ${
                        isInvited 
                          ? 'bg-indigo-50 border-indigo-400 text-indigo-950 font-bold' 
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <input
                          type="checkbox"
                          checked={isInvited}
                          onChange={() => handleToggleClassmate(c.id)}
                          className="rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="text-xs truncate">{c.name}</span>
                        <span className="text-[10px] text-slate-400 font-normal truncate">(@{c.username})</span>
                      </div>
                      {isInvited && <Check size={14} className="text-indigo-600 shrink-0" />}
                    </label>
                  );
                })
              )}
            </div>
          </div>

          {/* Privacy Rule Guarantee Notice */}
          <div className="p-3.5 bg-indigo-50/80 border border-indigo-200 rounded-2xl text-xs text-indigo-950 space-y-1">
            <p className="font-bold flex items-center gap-1.5 text-indigo-900">
              <ShieldCheck size={15} className="text-indigo-600" />
              <span>Strict Privacy Rule Enforced</span>
            </p>
            <p className="text-[11px] text-indigo-900/90 leading-normal">
              This private study group is <strong>NOT</strong> automatically available to other classmates taking these subjects. It is strictly available only to:
              <br />1. The specific classmates you add above.
              <br />2. The assigned subject teachers (who serve as academic moderators).
            </p>
          </div>
        </form>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleSubmit}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all flex items-center gap-1.5"
          >
            <Sparkles size={14} />
            {isSubmitting ? 'Creating Group...' : 'Create Private Group'}
          </button>
        </div>
      </div>
    </div>
  );
}
