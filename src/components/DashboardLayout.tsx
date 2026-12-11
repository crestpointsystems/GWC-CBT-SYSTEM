/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useApp } from '../store';
import { GraduationCap, LogOut, User as UserIcon, Calendar, BookOpen, Cloud, CloudOff, RefreshCw, Bell, Sparkles } from 'lucide-react';
import FullscreenToggle from './FullscreenToggle';
import { WatClock } from './WatClock';
import AIAssistantDrawer from './common/AIAssistantDrawer';
import NotificationsModal from './common/NotificationsModal';

interface SidebarItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
}

interface DashboardLayoutProps {
  sidebarItems: SidebarItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  children: React.ReactNode;
}

export default function DashboardLayout({
  sidebarItems,
  activeTab,
  onTabChange,
  children
}: DashboardLayoutProps) {
  const { user, token, logout, schoolSettings, isSupabaseConnected, lastSyncedTime, addToast } = useApp();
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnreadNotificationsCount = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const unread = data.filter(
          (n: any) => !n.isRead && !(user?.id && Array.isArray(n.readBy) && n.readBy.includes(user.id))
        ).length;
        setUnreadCount(unread);
      }
    } catch {
      // benign
    }
  };

  useEffect(() => {
    fetchUnreadNotificationsCount();
    const interval = setInterval(fetchUnreadNotificationsCount, 30000);
    return () => clearInterval(interval);
  }, [token]);

  return (
    <div className="min-h-screen w-screen flex bg-[#F8FAFC]">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 no-print">
        
        {/* Upper Brand */}
        <div className="p-5 border-b border-slate-100 flex items-center gap-3">
          {schoolSettings?.schoolLogo ? (
            <img 
              src={schoolSettings.schoolLogo} 
              alt="School Logo" 
              className="w-9 h-9 object-contain border border-slate-200/50 rounded-xl bg-white p-0.5 shadow-sm shrink-0" 
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-9 h-9 bg-[#2563EB] rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0">
              <GraduationCap size={18} />
            </div>
          )}
          <div>
            <h3 className="font-bold text-sm tracking-tight text-slate-900 leading-tight">CBT System</h3>
            <p className="text-[10px] text-slate-500 font-bold uppercase leading-none mt-0.5">Control Terminal</p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {sidebarItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 text-[#2563EB]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {React.cloneElement(item.icon as React.ReactElement<any>, {
                  size: 18,
                  className: isActive ? 'text-[#2563EB]' : 'text-slate-500'
                })}
                <span className="truncate">{item.label}</span>
                {item.badge !== undefined && item.badge !== null && Number(item.badge) > 0 && (
                  <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-black text-white bg-rose-600 shadow-2xs">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Dedicated Sidebar AI Assistant Card */}
        <div className="px-4 py-2">
          <button
            type="button"
            onClick={() => setIsAiDrawerOpen(true)}
            className="w-full flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 text-white shadow-sm hover:shadow-md transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2.5 text-left">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Sparkles size={16} className="text-amber-300" />
              </div>
              <div>
                <p className="text-xs font-bold leading-tight">
                  {user?.role === 'STUDENT' ? 'AI Study Helper' : 'AI Assistant'}
                </p>
                <p className="text-[10px] text-white/80 leading-none mt-0.5">Gemini 3.8 Flash</p>
              </div>
            </div>
            <span className="text-[10px] font-black bg-white/20 px-2 py-0.5 rounded-full uppercase tracking-wider">
              Ask
            </span>
          </button>
        </div>

        {/* Footer info & Logout */}
        <div className="p-4 border-t border-slate-100 space-y-3 bg-slate-50/50">
          <div className="flex items-center gap-2.5 px-1.5">
            <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center text-slate-600 font-bold text-xs shrink-0 uppercase">
              {user?.firstName[0]}{user?.lastName[0]}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate leading-none">{user?.firstName} {user?.lastName}</p>
              <p className="text-[10px] text-slate-500 font-medium capitalize mt-0.5">{user?.role?.toLowerCase()}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2 border border-slate-200 hover:border-red-200 hover:bg-red-50 hover:text-red-600 bg-white rounded-xl text-xs font-bold text-slate-600 cursor-pointer transition-all"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col overflow-x-hidden min-w-0">
        
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-8 flex items-center justify-between shrink-0 no-print">
          <div className="flex items-center gap-3">
            {schoolSettings?.schoolLogo && (
              <img 
                src={schoolSettings.schoolLogo} 
                alt="School Logo" 
                className="w-8 h-8 object-contain border border-slate-150 rounded-lg bg-white p-0.5 shadow-sm shrink-0" 
                referrerPolicy="no-referrer"
              />
            )}
            <div>
              <h1 className="text-sm font-bold text-slate-900 leading-none">
                {schoolSettings?.schoolName}
              </h1>
              <p className="text-[11px] font-medium text-slate-500 mt-1 flex items-center gap-1.5">
                <Calendar size={12} /> {schoolSettings?.currentSession} • {schoolSettings?.currentTerm}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Global Official West Africa Time (WAT) Clock */}
            <WatClock />

            {/* AI Assistant Trigger Button */}
            <button
              onClick={() => setIsAiDrawerOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-bold text-xs rounded-full cursor-pointer shadow-2xs transition-all"
              title="Open Institutional AI Study Helper (Gemini)"
            >
              <Sparkles size={13} className="text-amber-500" />
              <span>AI Study Helper</span>
            </button>

            {/* Notifications Bell */}
            <button
              onClick={() => {
                setIsNotificationsOpen(true);
              }}
              className="relative p-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl cursor-pointer transition-all"
              title="Institutional Notifications"
            >
              <Bell size={15} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white rounded-full text-[9px] font-black flex items-center justify-center animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Supabase Database Indicator */}
            {isSupabaseConnected ? (
              <span
                title={lastSyncedTime ? `Supabase PostgreSQL Active • Last Synced: ${lastSyncedTime}` : 'Supabase PostgreSQL Real-time Active'}
                className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs rounded-full select-none"
              >
                <Cloud size={13} className="text-emerald-600" />
                <span>Supabase PostgreSQL Active</span>
              </span>
            ) : (
              <span
                title="Supabase PostgreSQL offline or unreachable."
                className="flex items-center gap-1 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-700 font-semibold text-xs rounded-full select-none"
              >
                <CloudOff size={13} />
                Database Unreachable
              </span>
            )}

            <span className="text-xs px-2.5 py-1 bg-blue-50 border border-blue-100 text-[#2563EB] font-bold rounded-full select-none">
              Role: {user?.role}
            </span>

            {/* Global Fullscreen Toggle */}
            <FullscreenToggle />
          </div>
        </header>

        {/* Core Screen Space */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Institutional AI Assistant Drawer */}
      <AIAssistantDrawer
        token={token}
        user={user}
        isOpen={isAiDrawerOpen}
        onClose={() => setIsAiDrawerOpen(false)}
        addToast={addToast}
      />

      {/* Notifications Modal */}
      <NotificationsModal
        token={token}
        isOpen={isNotificationsOpen}
        onClose={() => {
          setIsNotificationsOpen(false);
          fetchUnreadNotificationsCount();
        }}
        addToast={addToast}
        onUnreadCountChange={setUnreadCount}
      />

    </div>
  );
}
