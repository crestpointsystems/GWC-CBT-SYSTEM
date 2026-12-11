/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useApp } from '../store';

interface FullscreenToggleProps {
  className?: string;
  variant?: 'button' | 'icon' | 'compact';
}

export default function FullscreenToggle({ className = '', variant = 'button' }: FullscreenToggleProps) {
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const { addToast } = useApp();

  useEffect(() => {
    const handleFSChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFSChange);
    document.addEventListener('webkitfullscreenchange', handleFSChange);
    document.addEventListener('mozfullscreenchange', handleFSChange);
    document.addEventListener('MSFullscreenChange', handleFSChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFSChange);
      document.removeEventListener('webkitfullscreenchange', handleFSChange);
      document.removeEventListener('mozfullscreenchange', handleFSChange);
      document.removeEventListener('MSFullscreenChange', handleFSChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        const elem = document.documentElement;
        if (elem.requestFullscreen) {
          await elem.requestFullscreen();
        } else if ((elem as any).webkitRequestFullscreen) {
          await (elem as any).webkitRequestFullscreen();
        } else if ((elem as any).msRequestFullscreen) {
          await (elem as any).msRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
      }
    } catch (err: any) {
      console.warn('Fullscreen request restriction:', err);
      // In sandboxed frames, suggest opening in dedicated tab if blocked
      addToast('Note: If running in an embedded preview frame, you can also open the tab or press Esc to toggle.', 'info');
    }
  };

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={toggleFullscreen}
        title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Enter Full Screen'}
        aria-label={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
        className={`p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all cursor-pointer flex items-center justify-center ${className}`}
      >
        {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
      </button>
    );
  }

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={toggleFullscreen}
        title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Enter Full Screen (Esc to exit)'}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer select-none ${
          isFullscreen 
            ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100' 
            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs'
        } ${className}`}
      >
        {isFullscreen ? <Minimize2 size={13} className="text-blue-600" /> : <Maximize2 size={13} className="text-slate-500" />}
        <span>{isFullscreen ? 'Exit' : 'Full Screen'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleFullscreen}
      title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Enter Full Screen (Press Esc to exit)'}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer select-none ${
        isFullscreen 
          ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100' 
          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-xs'
      } ${className}`}
    >
      {isFullscreen ? <Minimize2 size={14} className="text-blue-600" /> : <Maximize2 size={14} className="text-slate-500" />}
      <span>{isFullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
      <kbd className="hidden sm:inline-block ml-1 text-[10px] px-1 py-0.5 bg-slate-100 text-slate-500 rounded border border-slate-200 font-mono">
        Esc
      </kbd>
    </button>
  );
}
