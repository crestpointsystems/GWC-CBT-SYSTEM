import React, { useMemo } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import katex from 'katex';

interface RichTextDisplayProps {
  content?: string | null;
  className?: string;
  style?: React.CSSProperties;
  inline?: boolean;
}

/**
 * Safely renders rich text HTML while ensuring all mathematical LaTeX expressions
 * (whether formatted by Tiptap or raw $...$ / $$...$$ delimiters) are converted
 * into crisp, accessible KaTeX formulas.
 */
export function formatRichTextMath(rawHtml: string): string {
  if (!rawHtml) return '';

  let html = rawHtml;

  // 1. Process block math $$...$$
  html = html.replace(/\$\$([\s\S]+?)\$\$/g, (_, latex) => {
    try {
      return `<span class="katex-display-wrapper">${katex.renderToString(latex.trim(), {
        displayMode: true,
        throwOnError: false,
        strict: false,
      })}</span>`;
    } catch {
      return `$$${latex}$$`;
    }
  });

  // 2. Process inline math $...$ (avoiding currency signs by checking non-whitespace)
  html = html.replace(/\$([^\$\n]+?)\$/g, (_, latex) => {
    try {
      return katex.renderToString(latex.trim(), {
        displayMode: false,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return `$${latex}$`;
    }
  });

  return html;
}

/**
 * Preprocesses and normalizes AI-generated or raw markdown text:
 * - Un-squashes horizontal rules and headings
 * - Un-squashes inline bullet points onto dedicated lines
 * - Un-squashes markdown tables
 * - Converts LaTeX brackets \[ \] and \( \) into $ delimiters
 */
export function normalizeMarkdown(text: string): string {
  if (!text) return '';

  let t = text;

  // Convert standard LaTeX block math \[ ... \] to $$ ... $$ and \( ... \) to $ ... $
  t = t.replace(/\\\[([\s\S]*?)\\\]/g, '$$\n$1\n$$');
  t = t.replace(/\\\(([\s\S]*?)\\\)/g, '$$$1$$');

  // Ensure horizontal rules --- are padded with line breaks
  t = t.replace(/\s*---\s*/g, '\n\n---\n\n');

  // Ensure headings # ## ### #### are preceded by a double newline if not already
  t = t.replace(/([^\n])\s*(#{1,6}\s+)/g, '$1\n\n$2');

  // Ensure blockquotes > are preceded by newlines
  t = t.replace(/([^\n])\s+(>\s+)/g, '$1\n\n$2');

  // Separate squashed bullet items that follow sentence endings, colons, or parentheses
  t = t.replace(/([.!?:;\)])\s+([*•-]\s+)/g, '$1\n\n$2');

  // Separate nested bullet items like "* **Examples:** * *under..."
  t = t.replace(/(:\s+)\*\s+/g, '$1\n\n* ');
  t = t.replace(/(\))\s+\*\s+/g, '$1\n\n* ');

  // Ensure markdown table rows have line breaks
  t = t.replace(/\|\s*\|\s*/g, '|\n| ');

  return t;
}

function isHtmlContent(str: string): boolean {
  if (!str) return false;
  const trimmed = str.trim();
  // Check for common HTML opening tags
  return /<(p|div|span|h[1-6]|ul|ol|li|table|thead|tbody|tr|th|td|blockquote|pre|code|br|hr|img)\b[^>]*>/i.test(trimmed);
}

export default function RichTextDisplay({
  content,
  className = '',
  style,
  inline = false,
}: RichTextDisplayProps) {
  const isHtml = useMemo(() => {
    return isHtmlContent(content || '');
  }, [content]);

  const processedContent = useMemo(() => {
    if (!content) return '';
    if (isHtml) {
      return formatRichTextMath(content);
    }
    return normalizeMarkdown(content);
  }, [content, isHtml]);

  if (!content) {
    return null;
  }

  if (isHtml) {
    const Tag = inline ? 'span' : 'div';
    return (
      <Tag
        className={`prose prose-sm max-w-none text-inherit leading-relaxed ${className}`}
        style={style}
        dangerouslySetInnerHTML={{ __html: processedContent }}
      />
    );
  }

  const Tag = inline ? 'span' : 'div';

  return (
    <Tag className={`cbt-markdown ${className}`} style={style}>
      <Markdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
      >
        {processedContent}
      </Markdown>
    </Tag>
  );
}
