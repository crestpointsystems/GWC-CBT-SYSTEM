/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { X, GripHorizontal, FileText, Trash2 } from 'lucide-react';

interface NotepadProps {
  onClose: () => void;
  value: string;
  onChange: (val: string) => void;
}

export default function Notepad({ onClose, value, onChange }: NotepadProps) {
  const [position, setPosition] = useState({ x: window.innerWidth - 380, y: 350 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const newX = Math.max(0, Math.min(window.innerWidth - 350, e.clientX - dragStartRef.current.x));
      const newY = Math.max(0, Math.min(window.innerHeight - 450, e.clientY - dragStartRef.current.y));
      setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  return (
    <div
      className="fixed z-50 bg-amber-50 border border-amber-200 shadow-2xl rounded-xl overflow-hidden flex flex-col text-slate-800 transition-shadow"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: '320px',
        height: '280px'
      }}
    >
      {/* Ruled header */}
      <div
        onMouseDown={handleMouseDown}
        className="bg-amber-100 px-4 py-2 flex items-center justify-between cursor-move select-none border-b border-amber-250"
      >
        <div className="flex items-center gap-1.5 text-amber-900 font-bold text-xs tracking-wider uppercase font-sans">
          <GripHorizontal size={14} className="text-amber-500" />
          <FileText size={14} className="text-amber-700" />
          Scratchpad
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onChange('')}
            className="text-amber-700 hover:text-red-700 p-1 rounded hover:bg-amber-200 transition-all"
            title="Clear Scratchpad"
          >
            <Trash2 size={13} />
          </button>
          <button
            onClick={onClose}
            className="text-amber-700 hover:text-amber-950 p-1 rounded hover:bg-amber-200 transition-all"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Editor Area */}
      <div className="flex-1 p-3 flex flex-col relative bg-[linear-gradient(#fbf0d9_95%,#ebd8b3_95%)] bg-[size:100%_24px]">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Use this scratchpad to scribble ideas, math formulas, or rough work. Content remains saved during your exam session."
          className="flex-1 w-full h-full bg-transparent resize-none border-none outline-none font-mono text-sm leading-6 text-slate-800 placeholder-amber-600/50"
          style={{ lineHeight: '24px' }}
        />
      </div>
    </div>
  );
}
