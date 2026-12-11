import React from 'react';
import { Loader2, Server } from 'lucide-react';

interface StartupLoadingScreenProps {
  stage?: string;
  stepMessage?: string;
  stepNumber?: number;
  totalSteps?: number;
  schoolName?: string;
  schoolLogo?: string;
}

export default function StartupLoadingScreen({
  stepMessage,
  stepNumber = 1,
  totalSteps = 5,
  schoolName,
  schoolLogo
}: StartupLoadingScreenProps) {
  const percentage = Math.min(100, Math.round((stepNumber / totalSteps) * 100));

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 relative overflow-hidden select-none">
      {/* Background ambient lighting */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-sm bg-slate-900/90 border border-slate-800 rounded-2xl p-8 shadow-2xl backdrop-blur-xl flex flex-col items-center text-center relative z-10">
        
        {/* School Logo or Icon */}
        <div className="mb-5 relative">
          {schoolLogo ? (
            <img 
              src={schoolLogo} 
              alt={schoolName || 'School Logo'} 
              className="w-20 h-20 object-contain rounded-xl border border-slate-700 bg-slate-800 p-2 shadow-lg"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shadow-inner">
              <Server className="w-8 h-8 animate-pulse" />
            </div>
          )}
          <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-slate-950 p-1 rounded-full shadow-md">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          </div>
        </div>

        {/* School Name & Subtitle */}
        <h1 className="text-lg font-bold text-slate-100 tracking-tight mb-1">
          {schoolName || 'CBT School System'}
        </h1>
        <p className="text-xs text-slate-400 font-medium mb-6">
          Loading application, please wait...
        </p>

        {/* Progress Bar */}
        <div className="w-full bg-slate-800/80 rounded-full h-2 mb-3 overflow-hidden p-0.5 border border-slate-700/50">
          <div 
            className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-300 ease-out shadow-sm"
            style={{ width: `${percentage}%` }}
          />
        </div>

        {/* Simple Status Message */}
        <p className="text-xs text-slate-400 font-medium animate-pulse">
          {stepMessage || 'Loading settings...'}
        </p>
      </div>
    </div>
  );
}
