import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { cn } from '@/shared/lib/utils';
import { Heading } from '@/shared/ui/heading';
import { Separator } from '@/shared/ui/separator';

/**
 * Markdown nodes → CMS primitives. `node` is dropped so the mdast object never reaches the DOM.
 * The page owns the only `h1`, so a `#` in the body becomes an `h2`. Links stay plain text: the
 * documents are local and need none.
 */
const components: Components = {
  h1: ({ node: _node, ...props }) => (
    <Heading headingLevel="h2" variant="card" {...props} />
  ),
  h2: ({ node: _node, ...props }) => (
    <Heading headingLevel="h2" variant="card" className="text-lg" {...props} />
  ),
  h3: ({ node: _node, ...props }) => (
    <Heading headingLevel="h3" variant="card" {...props} />
  ),
  p: ({ node: _node, ...props }) => <p {...props} />,
  strong: ({ node: _node, ...props }) => (
    <strong className="font-semibold text-foreground-emphasis" {...props} />
  ),
  ul: ({ node: _node, ...props }) => (
    <ul className="flex list-disc flex-col gap-1.5 pl-5" {...props} />
  ),
  ol: ({ node: _node, ...props }) => (
    <ol
      className="flex list-decimal flex-col gap-1.5 pl-5 marker:text-muted-foreground"
      {...props}
    />
  ),
  code: ({ node: _node, ...props }) => (
    <code
      className="rounded bg-muted px-1 py-0.5 font-mono text-xs"
      {...props}
    />
  ),
  hr: () => <Separator />,
  a: ({ children }) => <>{children}</>,
  table: ({ node: _node, ...props }) => (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full border-collapse text-left text-sm" {...props} />
    </div>
  ),
  th: ({ node: _node, ...props }) => (
    <th
      className="border-b border-border px-3 py-2 font-semibold text-foreground-emphasis"
      {...props}
    />
  ),
  td: ({ node: _node, ...props }) => (
    <td
      className="border-b border-border px-3 py-2 align-top [tr:last-child>&]:border-b-0"
      {...props}
    />
  ),
};

interface MarkdownProps {
  children: string;
  className?: string;
}

/** Server-only Markdown (no `'use client'`): rendered to HTML, raw HTML in the source ignored. */
export function MarkdownDocument({ children, className }: MarkdownProps) {
  return (
    <div
      className={cn(
        'flex max-w-4xl flex-col gap-3 text-sm leading-6 text-foreground',
        '[&>h2:not(:first-child)]:mt-6 [&>h3:not(:first-child)]:mt-3',
        className,
      )}
    >
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </Markdown>
    </div>
  );
}
