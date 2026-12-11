import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useEditor, EditorContent, JSONContent } from '@tiptap/react';
import katex from 'katex';
import {
  Bold,
  Italic,
  Strikethrough,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  Table as TableIcon,
  Plus,
  Trash2,
  Undo,
  Redo,
  Sigma,
  Code,
  Minus,
  Sparkles,
  Info,
  Check,
  Copy,
  FileCode,
  FileJson,
  X,
  HelpCircle,
} from 'lucide-react';

import {
  getTeacherExtensions,
  getStudentExtensions,
  CBT_MATH_TEMPLATES,
  MathTemplate,
  exportToJson,
  exportToHtml,
  importFromJson,
  importFromHtml,
  insertMathAtSelection,
} from './tiptapConfig';
import { UserRole } from '../../types';

export interface DetailedEditorOutput {
  html: string;
  json: JSONContent;
  text: string;
}

export interface CbtRichTextEditorProps {
  mode?: 'TEACHER' | 'STUDENT' | 'ADMIN' | 'COMPACT';
  role?: UserRole;
  value?: string | JSONContent;
  onChange?: ((value: string, output?: DetailedEditorOutput) => void) | ((output: DetailedEditorOutput) => void);
  onDetailedChange?: (output: DetailedEditorOutput) => void;
  placeholder?: string;
  minHeight?: string;
  readOnly?: boolean;
  disabled?: boolean;
  label?: string;
  helperText?: string;
  className?: string;
  id?: string;
  showInspector?: boolean; // Show JSON/HTML export inspector
  showCounts?: boolean;
}

/**
 * Robust, self-contained Tiptap rich-text editor for CBT exams.
 * Supports Teacher & Admin Question Authoring (Full features, tables, math)
 * and Student Exam / Clarification Mode (Stripped-down, fast, intuitive math templates).
 */
export const CbtRichTextEditor: React.FC<CbtRichTextEditorProps> = ({
  mode: explicitMode,
  role,
  value = '',
  onChange,
  onDetailedChange,
  placeholder,
  minHeight = '140px',
  readOnly = false,
  disabled = false,
  label,
  helperText,
  className = '',
  id,
  showInspector = false,
  showCounts = true,
}) => {
  // Resolve effective mode based on explicitMode or role
  const mode: 'TEACHER' | 'STUDENT' | 'ADMIN' | 'COMPACT' = useMemo(() => {
    if (explicitMode) return explicitMode;
    if (role === 'STUDENT') return 'STUDENT';
    if (role === 'ADMIN') return 'ADMIN';
    if (role === 'TEACHER') return 'TEACHER';
    return 'STUDENT';
  }, [explicitMode, role]);

  const isEffectiveReadOnly = readOnly || disabled;

  const resolvedPlaceholder = placeholder || (
    mode === 'STUDENT' 
      ? 'Type your answer or question here... (Type $x^2$ or click Math Assistant for formulas)' 
      : mode === 'COMPACT'
      ? 'Enter details, explanation, or instructions...'
      : 'Compose question content, instructions, or theory prompts...'
  );

  const [isMathPaletteOpen, setIsMathPaletteOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('algebra');
  const [customLatexInput, setCustomLatexInput] = useState('');
  const [isBlockMath, setIsBlockMath] = useState(false);
  const [activeInspectorTab, setActiveInspectorTab] = useState<'NONE' | 'JSON' | 'HTML'>('NONE');
  const [copiedStatus, setCopiedStatus] = useState<string | null>(null);

  // Pick extension set based on mode
  const extensions = useMemo(() => {
    return (mode === 'TEACHER' || mode === 'ADMIN') 
      ? getTeacherExtensions() 
      : getStudentExtensions();
  }, [mode]);

  // Initialize editor
  const editor = useEditor({
    extensions,
    content: value || '',
    editable: !isEffectiveReadOnly,
    editorProps: {
      attributes: {
        class: `prose prose-sm max-w-none focus:outline-none p-3.5 text-neutral-800 selection:bg-indigo-100 font-sans leading-relaxed`,
        style: `min-height: ${minHeight};`,
      },
    },
    onUpdate: ({ editor: activeEditor }) => {
      const html = activeEditor.getHTML();
      const json = activeEditor.getJSON();
      const text = activeEditor.getText();
      const output: DetailedEditorOutput = { html, json, text };

      if (onDetailedChange) {
        onDetailedChange(output);
      }
      if (onChange) {
        (onChange as any)(html, output);
      }
    },
  });

  // Keep editor content in sync if value changes externally
  useEffect(() => {
    if (!editor) return;
    if (value === undefined || value === null) return;

    if (typeof value === 'string') {
      if (editor.getHTML() !== value) {
        importFromHtml(editor, value);
      }
    } else if (typeof value === 'object') {
      const currentJson = JSON.stringify(editor.getJSON());
      const newJson = JSON.stringify(value);
      if (currentJson !== newJson) {
        importFromJson(editor, value);
      }
    }
  }, [value, editor]);

  // Live KaTeX preview generator for math palette
  const liveKatexPreview = useMemo(() => {
    if (!customLatexInput.trim()) return null;
    try {
      return katex.renderToString(customLatexInput, {
        throwOnError: false,
        displayMode: isBlockMath,
      });
    } catch (err: any) {
      return `<span class="text-rose-500 font-mono text-xs">Invalid LaTeX: ${err.message}</span>`;
    }
  }, [customLatexInput, isBlockMath]);

  // Insert template handler
  const handleInsertTemplate = (template: MathTemplate) => {
    if (!editor) return;
    insertMathAtSelection(editor, template.latex, isBlockMath);
    setIsMathPaletteOpen(false);
    setCustomLatexInput('');
  };

  // Insert custom LaTeX
  const handleInsertCustomLatex = () => {
    if (!editor || !customLatexInput.trim()) return;
    insertMathAtSelection(editor, customLatexInput.trim(), isBlockMath);
    setCustomLatexInput('');
    setIsMathPaletteOpen(false);
  };

  // Copy helper
  const handleCopyInspectorContent = (type: 'JSON' | 'HTML') => {
    if (!editor) return;
    const content = type === 'JSON' 
      ? JSON.stringify(exportToJson(editor), null, 2)
      : exportToHtml(editor);

    navigator.clipboard.writeText(content).then(() => {
      setCopiedStatus(type);
      setTimeout(() => setCopiedStatus(null), 2000);
    });
  };

  if (!editor) {
    return (
      <div className="w-full h-36 bg-neutral-100 rounded-xl animate-pulse flex items-center justify-center text-xs text-neutral-400 font-mono">
        Loading rich text & math engine...
      </div>
    );
  }

  return (
    <div 
      id={id || 'cbt-rich-text-editor'}
      className={`w-full flex flex-col border border-neutral-300 rounded-xl overflow-hidden bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100 transition-all ${className}`}
    >
      {/* Header Label (if provided) */}
      {label && (
        <div className="px-3.5 pt-2.5 pb-1 flex items-center justify-between text-xs font-bold text-neutral-700 uppercase tracking-wider border-b border-neutral-100 bg-neutral-50/50">
          <span>{label}</span>
          <span className="text-[10px] text-neutral-400 font-normal">
            {mode === 'ADMIN' ? 'Admin Institutional Mode' : mode === 'TEACHER' ? 'Teacher Authoring Mode' : mode === 'COMPACT' ? 'Standard Editor' : 'Candidate Response Mode'}
          </span>
        </div>
      )}

      {/* TOOLBAR */}
      {!isEffectiveReadOnly && (
        <div className="bg-neutral-50 border-b border-neutral-200 px-2 py-1.5 flex flex-wrap items-center gap-1 text-xs select-none">
          {/* TEACHER / ADMIN MODE: Full Formatting Controls */}
          {(mode === 'TEACHER' || mode === 'ADMIN') && (
            <>
              {/* Headings */}
              <div className="flex items-center gap-0.5 pr-1.5 border-r border-neutral-300">
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                  className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('heading', { level: 1 }) ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-neutral-700'}`}
                  title="Heading 1"
                >
                  <Heading1 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                  className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('heading', { level: 2 }) ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-neutral-700'}`}
                  title="Heading 2"
                >
                  <Heading2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                  className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('heading', { level: 3 }) ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-neutral-700'}`}
                  title="Heading 3"
                >
                  <Heading3 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Bold, Italic, Strikethrough, Code */}
              <div className="flex items-center gap-0.5 px-1.5 border-r border-neutral-300">
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleBold().run()}
                  className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('bold') ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-neutral-700'}`}
                  title="Bold (Ctrl+B)"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                  className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('italic') ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-neutral-700'}`}
                  title="Italic (Ctrl+I)"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleStrike().run()}
                  className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('strike') ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-neutral-700'}`}
                  title="Strikethrough"
                >
                  <Strikethrough className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                  className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('codeBlock') ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-700'}`}
                  title="Code Block"
                >
                  <Code className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Lists & Quotes */}
              <div className="flex items-center gap-0.5 px-1.5 border-r border-neutral-300">
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleBulletList().run()}
                  className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('bulletList') ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-700'}`}
                  title="Bullet List"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleOrderedList().run()}
                  className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('orderedList') ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-700'}`}
                  title="Numbered List"
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().toggleBlockquote().run()}
                  className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('blockquote') ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-700'}`}
                  title="Blockquote"
                >
                  <Quote className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().setHorizontalRule().run()}
                  className="p-1.5 rounded hover:bg-neutral-200 text-neutral-700"
                  title="Divider Line"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Table Controls */}
              <div className="flex items-center gap-0.5 px-1.5 border-r border-neutral-300">
                <button
                  type="button"
                  onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
                  className="p-1.5 rounded hover:bg-neutral-200 text-neutral-700 flex items-center gap-1"
                  title="Insert 3x3 Table"
                >
                  <TableIcon className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-medium hidden sm:inline">Table</span>
                </button>
                {editor.isActive('table') && (
                  <>
                    <button
                      type="button"
                      onClick={() => editor.chain().focus().addRowAfter().run()}
                      className="px-1.5 py-0.5 rounded bg-neutral-200 hover:bg-neutral-300 text-[10px] font-medium text-neutral-700"
                      title="Add Row Below"
                    >
                      +Row
                    </button>
                    <button
                      type="button"
                      onClick={() => editor.chain().focus().addColumnAfter().run()}
                      className="px-1.5 py-0.5 rounded bg-neutral-200 hover:bg-neutral-300 text-[10px] font-medium text-neutral-700"
                      title="Add Column Right"
                    >
                      +Col
                    </button>
                    <button
                      type="button"
                      onClick={() => editor.chain().focus().deleteTable().run()}
                      className="p-1 rounded hover:bg-rose-100 text-rose-600"
                      title="Delete Table"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </>
                )}
              </div>
            </>
          )}

          {/* COMPACT MODE: Essential Formatting */}
          {mode === 'COMPACT' && (
            <div className="flex items-center gap-0.5 pr-2 border-r border-neutral-300">
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBold().run()}
                className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('bold') ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-neutral-700'}`}
                title="Bold"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleItalic().run()}
                className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('italic') ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-neutral-700'}`}
                title="Italic"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('bulletList') ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-700'}`}
                title="Bullet List"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('orderedList') ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-700'}`}
                title="Numbered List"
              >
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* STUDENT MODE: Essential Clean Formatting */}
          {mode === 'STUDENT' && (
            <div className="flex items-center gap-1 pr-2 border-r border-neutral-300">
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBold().run()}
                className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('bold') ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-neutral-700'}`}
                title="Bold"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleItalic().run()}
                className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('italic') ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-neutral-700'}`}
                title="Italic"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('bulletList') ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-700'}`}
                title="Bullet Points"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                className={`p-1.5 rounded hover:bg-neutral-200 transition-colors ${editor.isActive('orderedList') ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-700'}`}
                title="Numbered Steps"
              >
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* MATH FORMULA ASSISTANT BUTTON (Prominent in both modes) */}
          <div className="flex items-center gap-1 pl-1">
            <button
              type="button"
              onClick={() => setIsMathPaletteOpen(!isMathPaletteOpen)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                isMathPaletteOpen
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200'
              }`}
              title="Insert Math Equations (Fractions, Roots, Powers...)"
            >
              <Sigma className="w-3.5 h-3.5" />
              <span>{mode === 'STUDENT' ? 'Math Assistant' : 'Insert Equation'}</span>
              <Sparkles className="w-3 h-3 text-amber-500 animate-pulse" />
            </button>

            {/* Quick Math Shortcuts for Student */}
            {mode === 'STUDENT' && (
              <div className="hidden md:flex items-center gap-1 ml-1 text-[11px] text-neutral-500">
                <span className="text-[10px] text-neutral-400">Quick:</span>
                <button
                  type="button"
                  onClick={() => insertMathAtSelection(editor, '\\frac{a}{b}')}
                  className="px-1.5 py-0.5 rounded bg-white hover:bg-neutral-200 text-neutral-700 border border-neutral-200 font-mono text-[10px]"
                  title="Insert fraction a/b"
                >
                  a/b
                </button>
                <button
                  type="button"
                  onClick={() => insertMathAtSelection(editor, '\\sqrt{x}')}
                  className="px-1.5 py-0.5 rounded bg-white hover:bg-neutral-200 text-neutral-700 border border-neutral-200 font-mono text-[10px]"
                  title="Insert square root √x"
                >
                  √x
                </button>
                <button
                  type="button"
                  onClick={() => insertMathAtSelection(editor, 'x^{2}')}
                  className="px-1.5 py-0.5 rounded bg-white hover:bg-neutral-200 text-neutral-700 border border-neutral-200 font-mono text-[10px]"
                  title="Insert power x²"
                >
                  x²
                </button>
                <button
                  type="button"
                  onClick={() => insertMathAtSelection(editor, '\\times')}
                  className="px-1.5 py-0.5 rounded bg-white hover:bg-neutral-200 text-neutral-700 border border-neutral-200 font-mono text-[10px]"
                  title="Insert multiplication sign ×"
                >
                  ×
                </button>
              </div>
            )}
          </div>

          {/* Undo / Redo */}
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              className="p-1.5 rounded hover:bg-neutral-200 disabled:opacity-30 text-neutral-600"
              title="Undo (Ctrl+Z)"
            >
              <Undo className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              className="p-1.5 rounded hover:bg-neutral-200 disabled:opacity-30 text-neutral-600"
              title="Redo (Ctrl+Y)"
            >
              <Redo className="w-3.5 h-3.5" />
            </button>

            {/* Optional Inspector toggle */}
            {showInspector && (
              <div className="pl-1 border-l border-neutral-200 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveInspectorTab(activeInspectorTab === 'JSON' ? 'NONE' : 'JSON')}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${activeInspectorTab === 'JSON' ? 'bg-neutral-800 text-white' : 'bg-neutral-200 text-neutral-700'}`}
                  title="Inspect JSON structure"
                >
                  JSON
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInspectorTab(activeInspectorTab === 'HTML' ? 'NONE' : 'HTML')}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${activeInspectorTab === 'HTML' ? 'bg-neutral-800 text-white' : 'bg-neutral-200 text-neutral-700'}`}
                  title="Inspect clean HTML"
                >
                  HTML
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* EXPANDABLE MATH FORMULA PALETTE & ASSISTANT DRAWER */}
      {isMathPaletteOpen && !readOnly && (
        <div className="bg-indigo-50/70 border-b border-indigo-200 p-3 sm:p-4 space-y-3 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-indigo-950 uppercase tracking-wide flex items-center gap-1">
                <Sigma className="w-4 h-4 text-indigo-600" />
                Math Formula Palette & Templates
              </span>
              <span className="text-[11px] text-neutral-500 hidden sm:inline">
                (Click any template to insert into your text)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-indigo-900 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isBlockMath}
                  onChange={e => setIsBlockMath(e.target.checked)}
                  className="rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="font-medium text-[11px]">Centered Display Math ($$...$$)</span>
              </label>

              <button
                type="button"
                onClick={() => setIsMathPaletteOpen(false)}
                className="text-neutral-400 hover:text-neutral-700 p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
            {(['algebra', 'calculus', 'symbols', 'chemistry'] as const).map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-md capitalize font-semibold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-neutral-700 hover:bg-neutral-100 border border-neutral-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Template Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {CBT_MATH_TEMPLATES.filter(t => t.category === selectedCategory).map(template => {
              let renderedKatex = template.previewText;
              try {
                renderedKatex = katex.renderToString(template.latex, { throwOnError: false });
              } catch (_) {}

              return (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => handleInsertTemplate(template)}
                  className="p-2 bg-white rounded-lg border border-indigo-100 hover:border-indigo-400 hover:shadow-xs transition-all flex flex-col items-center justify-center text-center gap-1 group text-neutral-900"
                  title={`${template.description} (LaTeX: ${template.latex})`}
                >
                  <div
                    className="min-h-[28px] flex items-center justify-center pointer-events-none group-hover:scale-105 transition-transform"
                    dangerouslySetInnerHTML={{ __html: renderedKatex }}
                  />
                  <span className="text-[10px] font-medium text-neutral-500 group-hover:text-indigo-700 truncate max-w-full">
                    {template.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Direct Custom LaTeX Formula Input & Live Preview */}
          <div className="pt-2 border-t border-indigo-200/60 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex-1 flex items-center gap-1.5 bg-white border border-indigo-200 rounded-lg px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-indigo-500">
              <span className="text-xs font-mono font-bold text-indigo-400">$</span>
              <input
                type="text"
                value={customLatexInput}
                onChange={e => setCustomLatexInput(e.target.value)}
                placeholder="Or type custom LaTeX (e.g. \frac{1}{2} + \sqrt{9})"
                className="w-full text-xs font-mono focus:outline-none text-neutral-800 placeholder:text-neutral-400"
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleInsertCustomLatex();
                  }
                }}
              />
              <span className="text-xs font-mono font-bold text-indigo-400">$</span>
            </div>

            <button
              type="button"
              disabled={!customLatexInput.trim()}
              onClick={handleInsertCustomLatex}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold transition-colors whitespace-nowrap shadow-2xs"
            >
              Insert Formula
            </button>
          </div>

          {/* Live Math Preview Box */}
          {liveKatexPreview && (
            <div className="bg-white border border-indigo-200 rounded-lg p-2.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-indigo-400 uppercase">Live Preview:</span>
                <div dangerouslySetInnerHTML={{ __html: liveKatexPreview }} />
              </div>
              <span className="text-[10px] text-neutral-400 font-mono">{customLatexInput}</span>
            </div>
          )}

          {/* Math Typing Tip */}
          <div className="text-[11px] text-indigo-900/80 flex items-center gap-1.5 bg-indigo-100/50 p-2 rounded-lg">
            <Info className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>
              <strong>Quick Tip for Math:</strong> You can also type LaTeX directly in your text wrapped in single dollar signs like <code className="bg-white px-1 py-0.5 rounded text-indigo-700 font-mono">$E=mc^2$</code>. It will automatically render without moving your typing cursor!
            </span>
          </div>
        </div>
      )}

      {/* MAIN CONTENT EDITABLE CANVAS */}
      <div 
        className="relative flex-1 bg-white cursor-text" 
        style={{ minHeight }} 
        onClick={() => editor.commands.focus()}
      >
        <EditorContent editor={editor} />
      </div>

      {/* OPTIONAL JSON / HTML EXPORT INSPECTOR DRAWER */}
      {activeInspectorTab !== 'NONE' && (
        <div className="border-t border-neutral-300 bg-neutral-900 text-neutral-200 p-3 space-y-2 text-xs font-mono">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-emerald-400 font-bold uppercase">
                {activeInspectorTab === 'JSON' ? 'ProseMirror JSONContent' : 'Clean HTML Output'}
              </span>
              <span className="text-[10px] text-neutral-400">
                (Real-time database payload)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyInspectorContent(activeInspectorTab as 'JSON' | 'HTML')}
                className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-[11px] text-emerald-300 flex items-center gap-1 border border-neutral-700"
              >
                {copiedStatus === activeInspectorTab ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedStatus === activeInspectorTab ? 'Copied!' : 'Copy to Clipboard'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInspectorTab('NONE')}
                className="text-neutral-400 hover:text-white p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <pre className="max-h-48 overflow-y-auto bg-neutral-950 p-2.5 rounded-lg text-[11px] text-neutral-300 whitespace-pre-wrap leading-relaxed">
            {activeInspectorTab === 'JSON'
              ? JSON.stringify(exportToJson(editor), null, 2)
              : exportToHtml(editor)}
          </pre>
        </div>
      )}

      {/* FOOTER HELPER / CHAR & WORD COUNT */}
      {showCounts && (
        <div className="px-3.5 py-1.5 bg-neutral-50/80 border-t border-neutral-200 text-[11px] text-neutral-500 flex items-center justify-between">
          <span className="truncate pr-2">
            {helperText || (mode === 'STUDENT' ? 'CBT Secure Response Editor • Formatted formulas & math supported' : 'Rich Text & Math Editor • Tables & equations enabled')}
          </span>
          <div className="flex items-center gap-2 text-[10px] text-neutral-500 font-medium shrink-0">
            <span>{editor.getText().trim() ? editor.getText().trim().split(/\s+/).filter(Boolean).length : 0} words</span>
            <span>•</span>
            <span>{editor.getText().length} chars</span>
          </div>
        </div>
      )}
    </div>
  );
};
