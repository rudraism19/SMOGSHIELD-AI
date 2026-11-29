import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { isSafeHref } from '@/lib/utils';

export function SafeMarkdown({ content }: { content: string }) {
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none space-y-2.5 text-sm leading-relaxed">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) =>
            isSafeHref(href) ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-600 dark:text-emerald-400"
              >
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
          h1: ({ children }) => (
            <h3 className="mt-3 text-base font-bold text-foreground">{children}</h3>
          ),
          h2: ({ children }) => (
            <h4 className="mt-3 text-sm font-bold text-foreground">{children}</h4>
          ),
          h3: ({ children }) => (
            <h5 className="mt-2 text-sm font-semibold text-foreground">{children}</h5>
          ),
          ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal space-y-1 pl-5">{children}</ol>,
          blockquote: ({ children }) => (
            <blockquote className="rounded-r-lg border-l-4 border-emerald-600 bg-muted/70 px-3 py-2 text-xs text-foreground">
              {children}
            </blockquote>
          ),
          code: ({ children }) => (
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{children}</code>
          ),
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}
