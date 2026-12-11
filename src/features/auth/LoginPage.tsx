/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useApp } from '../../store';
import { GraduationCap, Lock, User as UserIcon } from 'lucide-react';
import FullscreenToggle from '../../components/FullscreenToggle';
import { WatClock } from '../../components/WatClock';

export default function LoginPage() {
  const { login, schoolSettings, refreshSettings } = useApp();

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Automatically fetch latest settings on mount
  useEffect(() => {
    refreshSettings();
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUsername || !loginPassword) return;
    
    setIsSubmitting(true);
    try {
      await login(loginUsername, loginPassword);
    } catch (err) {
      // Errors handled by store toast
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-8 relative">
      {/* Top bar controls */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <WatClock />
        <FullscreenToggle variant="button" />
      </div>

      <div className="w-full max-w-md flex flex-col gap-5">
        
        {/* Institutional Branding */}
        <div className="text-center">
          {schoolSettings?.schoolLogo ? (
            <img 
              src={schoolSettings.schoolLogo} 
              alt="School Logo" 
              className="mx-auto w-16 h-16 object-contain border border-slate-200/50 rounded-2xl bg-white p-1 shadow-md mb-2.5" 
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="mx-auto w-14 h-14 bg-[#2563EB] rounded-2xl flex items-center justify-center text-white shadow-md mb-2.5">
              <GraduationCap size={28} />
            </div>
          )}
          <h1 className="text-xl font-bold tracking-tight text-slate-950">
            {schoolSettings?.schoolName || 'Nigerian CBT Academy'}
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Institutional Computer-Based Testing Portal
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white border border-slate-200/80 shadow-lg rounded-2xl p-6">
          
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Username or Admission Number
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <UserIcon size={16} />
                </span>
                <input
                  type="text"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="Enter your username or admission number"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Security Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Lock size={16} />
                </span>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] text-white text-sm font-semibold rounded-xl shadow-sm cursor-pointer disabled:bg-[#3B82F6]/50 disabled:cursor-not-allowed transition-all mt-4"
            >
              {isSubmitting ? 'Verifying Credentials...' : 'Access My Account'}
            </button>
          </form>

        </div>

      </div>
    </div>
  );
}
