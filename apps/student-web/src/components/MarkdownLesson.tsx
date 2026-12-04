"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function MarkdownLesson({ content }: { content: string }) {
  return (
    <div className="space-y-4 text-slate-700 leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => (
            <h2 className="text-xl font-bold text-slate-900 pt-2 pb-1 border-b border-slate-100">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-base font-bold text-indigo-950 pt-3">{children}</h3>
          ),
          p: ({ children }) => <p className="text-[15px] leading-7 text-slate-700">{children}</p>,
          ul: ({ children }) => <ul className="list-disc pl-5 space-y-1.5 text-[15px]">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1.5 text-[15px]">{children}</ol>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-indigo-500 bg-indigo-50/60 px-4 py-3 rounded-r-lg text-slate-800 my-3">
              {children}
            </blockquote>
          ),
          code: ({ children }) => (
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-indigo-700 font-mono text-[13px] font-medium">
              {children}
            </code>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto my-4 rounded-xl border border-slate-200 shadow-2xs">
              <table className="w-full text-left text-sm border-collapse">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-slate-900 text-slate-100 text-xs uppercase tracking-wider">{children}</thead>
          ),
          th: ({ children }) => <th className="px-4 py-3 font-semibold border-r border-slate-800 last:border-r-0">{children}</th>,
          td: ({ children }) => (
            <td className="px-4 py-3 border-t border-slate-200 border-r border-slate-100 last:border-r-0 align-top">
              {children}
            </td>
          ),
          tr: ({ children }) => <tr className="even:bg-slate-50/70">{children}</tr>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
