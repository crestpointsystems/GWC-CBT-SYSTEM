import React, { useState, useEffect } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

interface DatabaseConnectionFailureProps {
  stage?: string;
  message?: string;
  details?: any;
  onRetry: () => void;
}

export default function DatabaseConnectionFailure({
  stage,
  message,
  details,
  onRetry
}: DatabaseConnectionFailureProps) {
  const [countdown, setCountdown] = useState(5);
  const [isRetrying, setIsRetrying] = useState(false);

  // Auto-retry timer every 5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          handleManualRetry();
          return 5;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleManualRetry = async () => {
    setIsRetrying(true);
    setCountdown(5);
    try {
      await onRetry();
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden select-none">
      {/* Subtle ambient glow */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg bg-slate-900/90 border border-slate-800 rounded-2xl p-8 shadow-2xl backdrop-blur-xl flex flex-col items-center text-center relative z-10">
        
        {/* Icon */}
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-5 shadow-inner">
          <WifiOff className="w-8 h-8" />
        </div>

        {/* Title & Message */}
        <h1 className="text-xl font-bold text-slate-100 tracking-tight mb-2">
          {stage === 'GEMINI_API_CHECK' ? 'Gemini AI Connection Unstable' : 'Database Connection Unavailable'}
        </h1>
        <p className="text-sm text-slate-400 leading-relaxed mb-4">
          {message || 'We are having trouble connecting to system services. The application requires verified backend connections before opening.'}
        </p>

        {stage && (
          <div className="w-full text-left bg-slate-950/80 border border-slate-800 rounded-xl p-3 mb-6 font-mono text-xs text-slate-300 overflow-x-auto space-y-1">
            <div><span className="text-amber-400 font-bold">Stage:</span> {stage}</div>
            {details && <div><span className="text-amber-400 font-bold">Details:</span> {typeof details === 'string' ? details : JSON.stringify(details)}</div>}
          </div>
        )}

        {/* Retry Button */}
        <button
          onClick={handleManualRetry}
          disabled={isRetrying}
          className="w-full py-3 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-emerald-900/30 disabled:opacity-50 mb-4"
        >
          <RefreshCw className={`w-4 h-4 ${isRetrying ? 'animate-spin' : ''}`} />
          {isRetrying ? 'Re-testing Connections...' : 'Retry System Connection'}
        </button>

        {/* Auto-retry counter */}
        <p className="text-xs text-slate-500 font-medium">
          Auto-retrying in <span className="text-slate-300 font-mono">{countdown}s</span>...
        </p>

      </div>
    </div>
  );
}
