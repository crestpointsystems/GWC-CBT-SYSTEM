/**
 * Tiptap Rich Text Editor Configuration for CBT System
 * 
 * ==============================================================================
 * ARCHITECTURAL DESIGN & CURSOR STABILITY EXPLANATION:
 * ==============================================================================
 * 
 * HOW THE MATH CONFIGURATION MANAGES LIVE KaTeX UPDATES WITHOUT DISRUPTING CURSOR FOCUS:
 * 
 * In standard naive implementations, re-rendering math equations on every keystroke
 * causes severe editor bugs:
 *   1. Rebuilding the DOM tree tears down contenteditable text nodes, causing the browser
 *      selection (caret position) to reset to the start of the editor or collapse entirely.
 *   2. Re-parsing the entire document string triggers expensive KaTeX layout recalculations,
 *      resulting in typing lag, missed keystrokes, and jittery scroll jumps during high-stakes exams.
 * 
 * HOW THIS TIPTAP + PROSEMIRROR INTEGRATION SOLVES THIS:
 *   1. ProseMirror Transaction Pipeline:
 *      ProseMirror treats document changes as immutable transaction diffs (Steps).
 *      When typing LaTeX inside delimiters (e.g. `$x^2$`), the text is initially captured as
 *      a standard inline text node within the active paragraph. The browser's native caret
 *      and DOM focus remain completely uninterrupted.
 * 
 *   2. Regex InputRules & Discrete Node Conversion:
 *      `@tiptap/extension-mathematics` uses ProseMirror InputRules. Only when the closing
 *      delimiter (e.g. the second `$`) is entered or matched does an atomic transaction fire
 *      that replaces ONLY the delimited range with an inline `inlineMath` or `blockMath`
 *      node.
 * 
 *   3. Isolated NodeView DOM Containment:
 *      The math node renders KaTeX into its own isolated NodeView DOM wrapper (`<span>` or `<div>`)
 *      with `contenteditable="false"`. KaTeX only updates that isolated element without re-rendering
 *      neighboring paragraphs or sibling nodes.
 * 
 *   4. Seamless Selection Mapping (`Selection.map`):
 *      ProseMirror maps the cursor position across the transaction replacement so the caret
 *      sits immediately after the newly rendered math atom, allowing the student to continue
 *      typing uninterrupted.
 * 
 *   5. Error-Tolerant Parsing (`throwOnError: false`):
 *      During incomplete typing (e.g. `$\frac{1}{` before the closing brace is typed),
 *      KaTeX will NOT throw fatal JavaScript runtime exceptions. Instead, it renders a subtle
 *      in-progress representation, preventing editor crash or freeze during active test sessions.
 * 
 * ==============================================================================
 */

import StarterKit from '@tiptap/starter-kit';
import { Mathematics } from '@tiptap/extension-mathematics';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';
import { Editor, Extension, JSONContent } from '@tiptap/react';

// Common KaTeX configuration options
export const commonKatexOptions = {
  throwOnError: false,
  errorColor: '#EF4444', // Tailwind red-500
  output: 'html' as const,
  strict: false,
  trust: false, // Disallow arbitrary HTML injection for security in CBT
  macros: {
    '\\RR': '\\mathbb{R}',
    '\\NN': '\\mathbb{N}',
    '\\ZZ': '\\mathbb{Z}',
    '\\QQ': '\\mathbb{Q}',
    '\\CC': '\\mathbb{C}',
  },
};

/**
 * 1. TEACHER CONFIGURATION
 * Designed for question authors: Full typography, tables, headings, lists, and mathematics.
 */
export function getTeacherExtensions(): Extension[] {
  return [
    StarterKit.configure({
      heading: {
        levels: [1, 2, 3],
      },
      codeBlock: {
        HTMLAttributes: {
          class: 'bg-neutral-900 text-emerald-400 p-3 rounded-lg font-mono text-xs my-2 overflow-x-auto',
        },
      },
      blockquote: {
        HTMLAttributes: {
          class: 'border-l-4 border-indigo-500 pl-3 italic text-neutral-600 my-2',
        },
      },
      bulletList: {
        HTMLAttributes: {
          class: 'list-disc pl-5 my-2 space-y-1',
        },
      },
      orderedList: {
        HTMLAttributes: {
          class: 'list-decimal pl-5 my-2 space-y-1',
        },
      },
    }),
    Table.configure({
      resizable: true,
      HTMLAttributes: {
        class: 'border-collapse table-auto w-full my-3 border border-neutral-300 text-xs text-left',
      },
    }),
    TableRow.configure({
      HTMLAttributes: {
        class: 'border-b border-neutral-200',
      },
    }),
    TableHeader.configure({
      HTMLAttributes: {
        class: 'border border-neutral-300 bg-neutral-100 font-bold p-2 text-neutral-800',
      },
    }),
    TableCell.configure({
      HTMLAttributes: {
        class: 'border border-neutral-200 p-2 text-neutral-700',
      },
    }),
    Mathematics.configure({
      katexOptions: commonKatexOptions,
      inlineOptions: {
        onClick: (node) => {
          console.debug('[Teacher Editor] Math clicked:', node.attrs.latex);
        },
      },
      blockOptions: {
        onClick: (node) => {
          console.debug('[Teacher Editor] Block Math clicked:', node.attrs.latex);
        },
      },
    }),
  ] as unknown as Extension[];
}

/**
 * 2. STUDENT CONFIGURATION
 * Clean, distraction-free environment: Essential formatting only, no complex tables or arbitrary code blocks,
 * highly optimized for rapid math calculation and formula entry.
 */
export function getStudentExtensions(): Extension[] {
  return [
    StarterKit.configure({
      heading: false, // Students don't need H1/H2 for answers
      codeBlock: false,
      horizontalRule: false,
      blockquote: false,
      bulletList: {
        HTMLAttributes: {
          class: 'list-disc pl-5 my-1.5 space-y-0.5',
        },
      },
      orderedList: {
        HTMLAttributes: {
          class: 'list-decimal pl-5 my-1.5 space-y-0.5',
        },
      },
    }),
    Mathematics.configure({
      katexOptions: commonKatexOptions,
    }),
  ] as unknown as Extension[];
}

/**
 * Math Formula Templates Catalog
 * User-friendly templates for students and teachers to click and insert.
 */
export interface MathTemplate {
  id: string;
  name: string;
  category: 'algebra' | 'calculus' | 'geometry' | 'symbols' | 'chemistry';
  latex: string;
  previewText: string;
  description: string;
}

export const CBT_MATH_TEMPLATES: MathTemplate[] = [
  // Basic Algebra
  {
    id: 'fraction',
    name: 'Fraction',
    category: 'algebra',
    latex: '\\frac{a}{b}',
    previewText: 'a/b',
    description: 'Standard numerator over denominator fraction',
  },
  {
    id: 'sqrt',
    name: 'Square Root',
    category: 'algebra',
    latex: '\\sqrt{x}',
    previewText: '√x',
    description: 'Radical square root',
  },
  {
    id: 'nth_root',
    name: 'N-th Root',
    category: 'algebra',
    latex: '\\sqrt[n]{x}',
    previewText: 'ⁿ√x',
    description: 'N-th degree radical root',
  },
  {
    id: 'exponent',
    name: 'Power / Exponent',
    category: 'algebra',
    latex: 'x^{2}',
    previewText: 'x²',
    description: 'Superscript power',
  },
  {
    id: 'subscript',
    name: 'Subscript',
    category: 'algebra',
    latex: 'x_{1}',
    previewText: 'x₁',
    description: 'Subscript index',
  },
  {
    id: 'quadratic',
    name: 'Quadratic Formula',
    category: 'algebra',
    latex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}',
    previewText: 'x = (-b ± √(b²-4ac))/2a',
    description: 'Full quadratic equation root formula',
  },

  // Calculus & Advanced
  {
    id: 'summation',
    name: 'Summation',
    category: 'calculus',
    latex: '\\sum_{i=1}^{n} x_i',
    previewText: '∑ xᵢ',
    description: 'Summation from i=1 to n',
  },
  {
    id: 'integral',
    name: 'Definite Integral',
    category: 'calculus',
    latex: '\\int_{a}^{b} f(x) \\, dx',
    previewText: '∫ f(x)dx',
    description: 'Definite integral between limits a and b',
  },
  {
    id: 'limit',
    name: 'Limit',
    category: 'calculus',
    latex: '\\lim_{x \\to 0} f(x)',
    previewText: 'lim f(x)',
    description: 'Limit approaching value',
  },
  {
    id: 'derivative',
    name: 'Derivative',
    category: 'calculus',
    latex: '\\frac{df}{dx}',
    previewText: 'df/dx',
    description: 'First derivative ratio',
  },

  // Mathematical Symbols
  {
    id: 'times',
    name: 'Multiplication',
    category: 'symbols',
    latex: '\\times',
    previewText: '×',
    description: 'Multiplication cross',
  },
  {
    id: 'divide',
    name: 'Division',
    category: 'symbols',
    latex: '\\div',
    previewText: '÷',
    description: 'Division symbol',
  },
  {
    id: 'plus_minus',
    name: 'Plus-Minus',
    category: 'symbols',
    latex: '\\pm',
    previewText: '±',
    description: 'Plus or minus sign',
  },
  {
    id: 'approx',
    name: 'Approximately',
    category: 'symbols',
    latex: '\\approx',
    previewText: '≈',
    description: 'Approximately equal',
  },
  {
    id: 'neq',
    name: 'Not Equal',
    category: 'symbols',
    latex: '\\neq',
    previewText: '≠',
    description: 'Not equal sign',
  },
  {
    id: 'leq',
    name: 'Less than or equal',
    category: 'symbols',
    latex: '\\leq',
    previewText: '≤',
    description: 'Less than or equal to',
  },
  {
    id: 'geq',
    name: 'Greater than or equal',
    category: 'symbols',
    latex: '\\geq',
    previewText: '≥',
    description: 'Greater than or equal to',
  },
  {
    id: 'pi',
    name: 'Pi',
    category: 'symbols',
    latex: '\\pi',
    previewText: 'π',
    description: 'Greek letter Pi',
  },
  {
    id: 'theta',
    name: 'Theta',
    category: 'symbols',
    latex: '\\theta',
    previewText: 'θ',
    description: 'Greek letter Theta (Angle)',
  },
  {
    id: 'infinity',
    name: 'Infinity',
    category: 'symbols',
    latex: '\\infty',
    previewText: '∞',
    description: 'Infinity symbol',
  },

  // Chemistry
  {
    id: 'water',
    name: 'Chemical Subscript',
    category: 'chemistry',
    latex: '\\text{H}_2\\text{O}',
    previewText: 'H₂O',
    description: 'Chemical formula with subscript',
  },
  {
    id: 'chem_arrow',
    name: 'Reaction Arrow',
    category: 'chemistry',
    latex: '\\rightarrow',
    previewText: '→',
    description: 'Chemical reaction arrow',
  },
];

/**
 * ==============================================================================
 * OUTPUT CONTROL & SERIALIZATION HELPERS
 * ==============================================================================
 */

/**
 * Exports editor content as standard ProseMirror JSON object.
 * Safe for database storage without HTML injection risks.
 */
export function exportToJson(editor: Editor | null): JSONContent | null {
  if (!editor) return null;
  return editor.getJSON();
}

/**
 * Exports editor content as sanitized, clean HTML string.
 */
export function exportToHtml(editor: Editor | null): string {
  if (!editor) return '';
  return editor.getHTML();
}

/**
 * Imports JSON structure into editor safely.
 */
export function importFromJson(editor: Editor | null, json: JSONContent | null | undefined): void {
  if (!editor || !json) return;
  editor.commands.setContent(json, { emitUpdate: true });
}

/**
 * Imports HTML string into editor.
 */
export function importFromHtml(editor: Editor | null, html: string): void {
  if (!editor) return;
  editor.commands.setContent(html || '<p></p>', { emitUpdate: true });
}

/**
 * Helper to insert an inline LaTeX equation at the current cursor position.
 * Preserves cursor selection immediately after the inserted node.
 */
export function insertMathAtSelection(editor: Editor | null, latex: string, isBlock: boolean = false): void {
  if (!editor) return;

  // Insert as inline math node
  if (isBlock) {
    (editor.chain().focus() as any).insertBlockMath?.({ latex }).run();
  } else {
    // If the insertInlineMath command exists, use it; otherwise insert $latex$ text which triggers InputRule
    if ((editor.commands as any).insertInlineMath) {
      (editor.chain().focus() as any).insertInlineMath({ latex }).run();
    } else {
      editor.chain().focus().insertContent(`$${latex}$ `).run();
    }
  }
}
