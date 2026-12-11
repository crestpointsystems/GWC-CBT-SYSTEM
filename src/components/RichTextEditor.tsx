/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CbtRichTextEditor, CbtRichTextEditorProps, DetailedEditorOutput } from './common/CbtRichTextEditor';
import { useApp } from '../store';
import { UserRole } from '../types';

export interface RichTextEditorProps extends Omit<CbtRichTextEditorProps, 'onChange'> {
  value: string;
  onChange: ((value: string) => void) | ((value: string, details?: DetailedEditorOutput) => void) | ((output: DetailedEditorOutput) => void);
  onDetailedChange?: (output: DetailedEditorOutput) => void;
  placeholder?: string;
  minHeight?: string;
  disabled?: boolean;
  readOnly?: boolean;
  id?: string;
  mode?: 'TEACHER' | 'STUDENT' | 'ADMIN' | 'COMPACT';
  role?: UserRole;
  label?: string;
  helperText?: string;
  className?: string;
  showInspector?: boolean;
  showCounts?: boolean;
}

/**
 * Universal portal-wide Rich Text Editor component.
 * Powered by Tiptap v2, KaTeX mathematics, and tables.
 * Automatically adapts to the logged in user's role (Teacher vs Student)
 * or explicit mode parameter.
 */
export default function RichTextEditor({
  value,
  onChange,
  onDetailedChange,
  mode,
  role: explicitRole,
  placeholder,
  minHeight = '140px',
  disabled = false,
  readOnly = false,
  id,
  label,
  helperText,
  className = '',
  showInspector = false,
  showCounts = true,
}: RichTextEditorProps) {
  const { user } = useApp();

  // Resolve role: from prop or current authenticated session
  const effectiveRole = explicitRole || user?.role || 'STUDENT';

  // Determine mode
  const resolvedMode: 'TEACHER' | 'STUDENT' | 'ADMIN' | 'COMPACT' = mode || (
    effectiveRole === 'ADMIN' 
      ? 'ADMIN' 
      : effectiveRole === 'TEACHER' 
      ? 'TEACHER' 
      : 'STUDENT'
  );

  return (
    <CbtRichTextEditor
      id={id}
      mode={resolvedMode}
      role={effectiveRole}
      value={value}
      onChange={onChange}
      onDetailedChange={onDetailedChange}
      placeholder={placeholder}
      minHeight={minHeight}
      readOnly={readOnly}
      disabled={disabled}
      label={label}
      helperText={helperText}
      className={className}
      showInspector={showInspector}
      showCounts={showCounts}
    />
  );
}

export { CbtRichTextEditor };
export type { DetailedEditorOutput };
