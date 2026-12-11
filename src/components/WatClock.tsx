import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

interface WatClockProps {
  compact?: boolean;
  className?: string;
  showIcon?: boolean;
}

export const WatClock: React.FC<WatClockProps> = ({ 
  compact = false, 
  className = '', 
  showIcon = true 
}) => {
  const [watTime, setWatTime] = useState<string>('');
  const [watDate, setWatDate] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();

      // Format time in West Africa Time (WAT - Africa/Lagos, UTC+1)
      const timeFormatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Lagos',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });

      // Format date in WAT
      const dateFormatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Lagos',
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });

      setWatTime(timeFormatter.format(now));
      setWatDate(dateFormatter.format(now));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!watTime) return null;

  if (compact) {
    return (
      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-900/90 text-slate-100 rounded-lg text-[11px] font-mono shadow-sm select-none border border-slate-700/60 ${className}`}>
        {showIcon && <Clock size={12} className="text-amber-400 shrink-0 animate-pulse" />}
        <span className="font-semibold">{watTime}</span>
        <span className="text-[9px] font-bold text-amber-400 bg-amber-400/10 px-1 py-0.2 rounded">WAT</span>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200/90 rounded-xl text-xs font-mono shadow-sm select-none hover:bg-slate-100/70 transition-colors ${className}`}>
      {showIcon && <Clock size={14} className="text-[#2563EB] shrink-0" />}
      <div className="flex items-center gap-1.5 leading-none">
        <span className="text-slate-600 font-medium text-[11px]">{watDate}</span>
        <span className="text-slate-300 font-bold">•</span>
        <span className="text-slate-900 font-bold text-[11px]">{watTime}</span>
        <span className="text-[9px] font-black uppercase text-[#2563EB] bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
          WAT
        </span>
      </div>
    </div>
  );
};
