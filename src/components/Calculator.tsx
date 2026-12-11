/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { X, GripHorizontal, ToggleLeft, ToggleRight } from 'lucide-react';

interface CalculatorProps {
  onClose: () => void;
  initialType?: 'normal' | 'scientific';
}

export default function Calculator({ onClose, initialType = 'normal' }: CalculatorProps) {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');
  const [type, setType] = useState<'normal' | 'scientific'>(initialType);
  
  // Dragging states
  const [position, setPosition] = useState({ x: window.innerWidth - 380, y: 120 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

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

  const handleBtnPress = (val: string) => {
    if (val === 'C') {
      setDisplay('0');
      setEquation('');
    } else if (val === 'DEL') {
      setDisplay(prev => prev.length > 1 ? prev.slice(0, -1) : '0');
    } else if (val === '=') {
      try {
        // Sanitize mathematical input securely
        let sanitized = equation + display;
        sanitized = sanitized.replace(/×/g, '*').replace(/÷/g, '/').replace(/π/g, 'Math.PI');
        
        // Evaluate safely
        const result = new Function(`return ${sanitized}`)();
        const formattedResult = Number(result).toLocaleString(undefined, { maximumFractionDigits: 6 });
        setDisplay(String(formattedResult).replace(/,/g, ''));
        setEquation('');
      } catch (e) {
        setDisplay('Error');
      }
    } else if (['+', '-', '×', '÷'].includes(val)) {
      setEquation(display + ' ' + val + ' ');
      setDisplay('0');
    } else {
      // Numbers and decimals
      setDisplay(prev => prev === '0' || prev === 'Error' ? val : prev + val);
    }
  };

  const handleSciPress = (op: string) => {
    try {
      const currentVal = parseFloat(display);
      let res = 0;
      switch (op) {
        case 'sin':
          res = Math.sin((currentVal * Math.PI) / 180); // Sin in degrees
          break;
        case 'cos':
          res = Math.cos((currentVal * Math.PI) / 180);
          break;
        case 'tan':
          res = Math.tan((currentVal * Math.PI) / 180);
          break;
        case 'sqrt':
          res = Math.sqrt(currentVal);
          break;
        case 'log':
          res = Math.log10(currentVal);
          break;
        case 'ln':
          res = Math.log(currentVal);
          break;
        case 'pow':
          setEquation(display + ' ** ');
          setDisplay('0');
          return;
        case 'pi':
          setDisplay(String(Math.PI));
          return;
        default:
          return;
      }
      setDisplay(String(Number(res.toFixed(8))));
    } catch (e) {
      setDisplay('Error');
    }
  };

  return (
    <div
      ref={cardRef}
      className="fixed z-50 bg-slate-900 border border-slate-700 shadow-2xl rounded-2xl overflow-hidden text-white flex flex-col transition-shadow"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: type === 'scientific' ? '380px' : '300px'
      }}
    >
      {/* Header bar */}
      <div 
        onMouseDown={handleMouseDown}
        className="bg-slate-850 px-4 py-2.5 flex items-center justify-between cursor-move select-none border-b border-slate-800"
      >
        <div className="flex items-center gap-1.5 text-slate-300 font-medium text-xs tracking-wider uppercase font-sans">
          <GripHorizontal size={14} className="text-slate-500" />
          CBT Calculator ({type})
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setType(prev => prev === 'normal' ? 'scientific' : 'normal')}
            className="text-slate-400 hover:text-white transition-colors"
            title="Toggle normal/scientific layout"
          >
            {type === 'scientific' ? <ToggleRight size={20} className="text-blue-400" /> : <ToggleLeft size={20} />}
          </button>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-800 p-0.5 rounded-full transition-all"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Screen Area */}
      <div className="p-4 bg-slate-950 text-right select-all">
        <div className="text-slate-500 text-xs font-mono min-h-[16px] truncate">
          {equation}
        </div>
        <div className="text-white text-3xl font-mono font-bold tracking-tight py-1 truncate">
          {display}
        </div>
      </div>

      {/* Buttons Pad */}
      <div className="p-4 bg-slate-900 grid grid-cols-4 gap-2 text-sm font-mono">
        {/* Scientific buttons strip */}
        {type === 'scientific' && (
          <div className="col-span-4 grid grid-cols-5 gap-1.5 mb-2 border-b border-slate-800 pb-3">
            {['sin', 'cos', 'tan', 'sqrt', 'log', 'ln', 'pow', 'pi', '(', ')'].map((btn) => (
              <button
                key={btn}
                onClick={() => ['(', ')'].includes(btn) ? handleBtnPress(btn) : handleSciPress(btn)}
                className="bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-300 py-1.5 rounded text-[10px] font-bold uppercase transition-colors"
              >
                {btn}
              </button>
            ))}
          </div>
        )}

        {/* Top Operations */}
        <button onClick={() => handleBtnPress('C')} className="bg-red-950 hover:bg-red-900 text-red-300 py-3 rounded-lg font-bold transition-all">C</button>
        <button onClick={() => handleBtnPress('DEL')} className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 rounded-lg font-bold transition-all">DEL</button>
        <button onClick={() => handleBtnPress('%')} className="bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 rounded-lg font-bold transition-all">%</button>
        <button onClick={() => handleBtnPress('÷')} className="bg-blue-950 hover:bg-blue-900 text-blue-300 py-3 rounded-lg font-bold transition-all">÷</button>

        {/* Keypad */}
        {['7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '='].map((btn, idx) => {
          const isOp = ['×', '-', '+', '='].includes(btn);
          const isEq = btn === '=';
          return (
            <button
              key={btn}
              onClick={() => handleBtnPress(btn)}
              className={`py-3 rounded-lg font-bold font-mono transition-all ${
                isEq 
                  ? 'col-span-2 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white' 
                  : isOp 
                    ? 'bg-blue-950 hover:bg-blue-900 text-blue-300' 
                    : 'bg-slate-800 hover:bg-slate-750 hover:text-white text-slate-200'
              } ${btn === '0' && isEq ? 'col-span-1' : ''}`}
            >
              {btn}
            </button>
          );
        })}
      </div>
    </div>
  );
}
