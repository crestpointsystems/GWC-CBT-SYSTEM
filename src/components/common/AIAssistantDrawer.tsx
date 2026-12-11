/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, Sparkles, Send, X, MessageSquare, ChevronRight, 
  HelpCircle, Lightbulb, BookOpen, Trash2
} from 'lucide-react';
import { AIChatMessage } from '../../types';
import RichTextDisplay from '../common/RichTextDisplay';

interface AIAssistantDrawerProps {
  token: string | null;
  user: any;
  isOpen: boolean;
  onClose: () => void;
  activeContext?: string;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export default function AIAssistantDrawer({
  token,
  user,
  isOpen,
  onClose,
  activeContext,
  addToast
}: AIAssistantDrawerProps) {
  const [messages, setMessages] = useState<AIChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      content: `Hello ${user?.firstName || 'there'}! I am your institutional AI Study & CBT Assistant powered by Google Gemini. Ask me to explain concepts, step through math formulas, break down topics from your syllabus, or guide your exam preparation!`,
      timestamp: new Date().toISOString()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSend = async (customPrompt?: string) => {
    const textToSend = (customPrompt || input).trim();
    if (!textToSend || !token) return;

    const userMsg: AIChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMsg]);
    if (!customPrompt) setInput('');
    setIsLoading(true);

    try {
      // Build history for endpoint
      const history = messages.map(m => ({
        role: m.role,
        content: m.content
      }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          message: textToSend,
          history,
          context: activeContext || (user?.role === 'STUDENT' ? 'Student preparing for school CBT exams' : 'Teacher/Administrator managing CBT system')
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to get response from Gemini AI');
      }

      const data = await res.json();
      const assistantMsg: AIChatMessage = {
        id: `a-${Date.now()}`,
        role: 'model',
        content: data.reply,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      addToast(err.message || 'AI helper request error', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-96 bg-white border-l border-slate-200 shadow-2xl flex flex-col animate-slide-left">
      {/* Header */}
      <div className="p-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center text-white backdrop-blur-xs">
            <Sparkles size={16} className="text-amber-300" />
          </div>
          <div>
            <h3 className="font-black text-xs tracking-wide uppercase">AI Study Helper</h3>
            <p className="text-[10px] text-blue-100">Powered by Gemini 3.8 Flash</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setMessages([
              {
                id: 'welcome',
                role: 'model',
                content: `Chat cleared! How can I assist your studies or CBT practice today?`,
                timestamp: new Date().toISOString()
              }
            ])}
            className="p-1.5 hover:bg-white/20 rounded-lg text-white/80 hover:text-white cursor-pointer"
            title="Clear Chat"
          >
            <Trash2 size={14} />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/20 rounded-lg text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Suggested Quick Prompts */}
      <div className="p-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto text-[11px]">
        <button
          onClick={() => handleSend("Explain how to solve quadratic equations with the quadratic formula.")}
          className="px-2.5 py-1 bg-white hover:bg-blue-50 hover:text-blue-600 border border-slate-200 rounded-lg font-medium text-slate-700 whitespace-nowrap cursor-pointer transition-all shrink-0"
        >
          📐 Quadratic Formula
        </button>
        <button
          onClick={() => handleSend("Give me 3 practice tips for passing CBT objective exams without panicking.")}
          className="px-2.5 py-1 bg-white hover:bg-blue-50 hover:text-blue-600 border border-slate-200 rounded-lg font-medium text-slate-700 whitespace-nowrap cursor-pointer transition-all shrink-0"
        >
          💡 CBT Exam Tips
        </button>
        <button
          onClick={() => handleSend("Explain photosynthesis light and dark reactions simply.")}
          className="px-2.5 py-1 bg-white hover:bg-blue-50 hover:text-blue-600 border border-slate-200 rounded-lg font-medium text-slate-700 whitespace-nowrap cursor-pointer transition-all shrink-0"
        >
          🌿 Photosynthesis
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/50">
        {messages.map(msg => {
          const isAssistant = msg.role === 'model';
          return (
            <div
              key={msg.id}
              className={`flex gap-2.5 ${isAssistant ? 'items-start' : 'items-end flex-row-reverse'}`}
            >
              <div className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                isAssistant ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-700 text-white'
              }`}>
                {isAssistant ? <Bot size={14} /> : user?.firstName?.[0] || 'U'}
              </div>

              <div className={`max-w-[85%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                isAssistant 
                  ? 'bg-white border border-slate-200 text-slate-800 shadow-xs' 
                  : 'bg-blue-600 text-white shadow-xs'
              }`}>
                {isAssistant ? (
                  <RichTextDisplay content={msg.content} />
                ) : (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2 p-3 bg-white border border-slate-200 rounded-2xl text-xs text-slate-500 w-fit">
            <Sparkles size={13} className="animate-spin text-blue-600" />
            Gemini AI is thinking...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Composer */}
      <div className="p-3 bg-white border-t border-slate-200 space-y-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            placeholder="Ask a question or request explanation..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
            className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-600 font-medium"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="p-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-xl cursor-pointer shadow-xs transition-all shrink-0"
          >
            <Send size={14} />
          </button>
        </form>
        <p className="text-[10px] text-slate-400 text-center">
          Institutional AI Study Companion • Answers aligned with school curriculum
        </p>
      </div>
    </div>
  );
}
