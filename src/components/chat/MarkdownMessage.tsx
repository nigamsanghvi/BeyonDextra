import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code key={idx} className="px-1.5 py-0.5 rounded bg-background/80 border border-border font-mono text-xs">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-border bg-zinc-950 text-zinc-100">
      <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-900 border-b border-zinc-800 text-xs text-zinc-400">
        <span className="font-mono uppercase">{lang || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 hover:text-white transition-colors"
          aria-label="Copy code"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs font-mono leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function MarkdownMessage({ content }: { content: string }) {
  // Split fenced code blocks first
  const segments = content.split(/(```[\w-]*\n[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {segments.map((seg, sIdx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const firstNl = seg.indexOf('\n');
          const lang = firstNl > 3 ? seg.slice(3, firstNl).trim() : '';
          const code = seg.slice(firstNl + 1, -3).replace(/\n$/, '');
          return <CodeBlock key={sIdx} lang={lang} code={code} />;
        }

        const lines = seg.split('\n');
        const nodes: React.ReactNode[] = [];
        let listItems: { ordered: boolean; text: string }[] = [];

        const flushList = (keyPrefix: string) => {
          if (listItems.length === 0) return;
          const ordered = listItems[0].ordered;
          const Tag = ordered ? 'ol' : 'ul';
          nodes.push(
            <Tag
              key={`${keyPrefix}-list`}
              className={ordered ? 'list-decimal pl-5 space-y-1' : 'list-disc pl-5 space-y-1'}
            >
              {listItems.map((it, i) => (
                <li key={i}>{renderInline(it.text)}</li>
              ))}
            </Tag>
          );
          listItems = [];
        };

        lines.forEach((line, lIdx) => {
          const trimmed = line.trim();
          if (!trimmed) {
            flushList(`${sIdx}-${lIdx}`);
            return;
          }
          if (trimmed.startsWith('### ')) {
            flushList(`${sIdx}-${lIdx}`);
            nodes.push(
              <h3 key={`${sIdx}-${lIdx}`} className="font-semibold text-base mt-3 mb-1 text-foreground">
                {renderInline(trimmed.slice(4))}
              </h3>
            );
          } else if (trimmed.startsWith('## ')) {
            flushList(`${sIdx}-${lIdx}`);
            nodes.push(
              <h2 key={`${sIdx}-${lIdx}`} className="font-bold text-lg mt-3 mb-1 text-foreground">
                {renderInline(trimmed.slice(3))}
              </h2>
            );
          } else if (trimmed.startsWith('> ')) {
            flushList(`${sIdx}-${lIdx}`);
            nodes.push(
              <blockquote
                key={`${sIdx}-${lIdx}`}
                className="border-l-2 border-primary pl-3 py-1 bg-primary/5 rounded-r text-muted-foreground"
              >
                {renderInline(trimmed.slice(2))}
              </blockquote>
            );
          } else if (/^[-•*]\s+/.test(trimmed)) {
            if (listItems.length > 0 && listItems[0].ordered) flushList(`${sIdx}-${lIdx}`);
            listItems.push({ ordered: false, text: trimmed.replace(/^[-•*]\s+/, '') });
          } else if (/^\d+\.\s+/.test(trimmed)) {
            if (listItems.length > 0 && !listItems[0].ordered) flushList(`${sIdx}-${lIdx}`);
            listItems.push({ ordered: true, text: trimmed.replace(/^\d+\.\s+/, '') });
          } else {
            flushList(`${sIdx}-${lIdx}`);
            nodes.push(<p key={`${sIdx}-${lIdx}`}>{renderInline(trimmed)}</p>);
          }
        });

        flushList(`${sIdx}-end`);
        return <React.Fragment key={sIdx}>{nodes}</React.Fragment>;
      })}
    </div>
  );
}
