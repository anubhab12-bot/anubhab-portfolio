import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SafeMarkdown } from './SafeMarkdown';

describe('SafeMarkdown', () => {
  it('renders bold, inline code, and bullet lists cleanly', () => {
    const { container } = render(
      <SafeMarkdown
        content={'**AI Microservice:** Built with `FastAPI`\n\n- Item one\n- Item two'}
      />,
    );
    expect(container.querySelector('strong')?.textContent).toBe('AI Microservice:');
    expect(container.querySelector('code')?.textContent).toBe('FastAPI');
    expect(screen.getByText('Item one')).toBeInTheDocument();
    expect(screen.getByText('Item two')).toBeInTheDocument();
  });

  it('blocks raw script tags and unsafe javascript: links', () => {
    const { container } = render(
      <SafeMarkdown content={'Safe text <script>alert(1)</script> [click](javascript:alert(2))'} />,
    );
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('a')).toBeNull();
    expect(screen.getByText(/Safe text/)).toBeInTheDocument();
  });
});
