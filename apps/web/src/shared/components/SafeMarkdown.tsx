import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * XSS-safe Markdown renderer (never enables rehype-raw / dangerouslySetInnerHTML).
 * Renders **bold**, *italic*, headings, lists, blockquotes, inline `code`, fenced code blocks,
 * GFM tables, and safe http/https/mailto links using our dark editorial design system.
 */
export function SafeMarkdown({
  content,
  compact = false,
  className = '',
}: {
  content: string;
  compact?: boolean;
  className?: string;
}) {
  if (!content.trim()) {
    return null;
  }

  return (
    <div
      className={`space-y-3 text-slate-300 ${compact ? 'text-sm leading-relaxed' : 'text-[15px] leading-7'} ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        allowedElements={[
          'p',
          'br',
          'strong',
          'em',
          'del',
          'h1',
          'h2',
          'h3',
          'h4',
          'ul',
          'ol',
          'li',
          'blockquote',
          'code',
          'pre',
          'a',
          'hr',
          'table',
          'thead',
          'tbody',
          'tr',
          'th',
          'td',
        ]}
        unwrapDisallowed
        components={{
          h1: ({ children }) => (
            <h2 className="mt-5 font-display text-xl font-bold tracking-tight text-white">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h3 className="mt-5 font-display text-lg font-semibold tracking-tight text-white">
              {children}
            </h3>
          ),
          h3: ({ children }) => (
            <h4 className="mt-4 font-display text-base font-semibold text-slate-100">{children}</h4>
          ),
          h4: ({ children }) => (
            <h5 className="mt-3 text-sm font-semibold text-slate-100">{children}</h5>
          ),
          p: ({ children }) => <p className="text-slate-300">{children}</p>,
          strong: ({ children }) => (
            <strong className="font-semibold text-white">{children}</strong>
          ),
          em: ({ children }) => <em className="italic text-slate-200">{children}</em>,
          ul: ({ children }) => (
            <ul className="my-2 list-disc space-y-1.5 pl-5 marker:text-accent">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2 list-decimal space-y-1.5 pl-5 marker:text-accent">{children}</ol>
          ),
          li: ({ children }) => <li className="pl-0.5 text-slate-300">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-3 border-l-2 border-accent/60 bg-white/[0.03] px-4 py-2 italic text-slate-300 rounded-r-lg">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => {
            const safe =
              href &&
              (href.startsWith('https://') ||
                href.startsWith('http://') ||
                href.startsWith('mailto:') ||
                href.startsWith('/'));
            if (!safe) return <span>{children}</span>;
            return (
              <a
                href={href}
                target={href.startsWith('/') ? undefined : '_blank'}
                rel={href.startsWith('/') ? undefined : 'noreferrer noopener'}
                className="font-medium text-accent underline decoration-accent/40 underline-offset-2 transition hover:decoration-accent"
              >
                {children}
              </a>
            );
          },
          code: ({ className: codeClass, children }) => {
            const isBlock = Boolean(codeClass && codeClass.includes('language-'));
            if (isBlock) {
              return (
                <code className="block overflow-x-auto rounded-xl border border-white/10 bg-[#05070a] p-4 font-mono text-xs leading-relaxed text-slate-200">
                  {children}
                </code>
              );
            }
            return (
              <code className="rounded-md border border-white/10 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.86em] text-accent">
                {children}
              </code>
            );
          },
          pre: ({ children }) => <pre className="my-3">{children}</pre>,
          hr: () => <hr className="my-5 border-white/10" />,
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-left text-xs">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-white/[0.04] text-slate-200">{children}</thead>
          ),
          th: ({ children }) => <th className="px-3 py-2 font-semibold">{children}</th>,
          td: ({ children }) => (
            <td className="border-t border-white/5 px-3 py-2 text-slate-300">{children}</td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
