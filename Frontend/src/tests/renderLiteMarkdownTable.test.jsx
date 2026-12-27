import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { renderLiteMarkdown } from '../utils/renderLiteMarkdown';
import { formatClock } from '../utils/formatClock';

describe('renderLiteMarkdown tables', () => {
  it('renders a markdown table as a real table', () => {
    const md = 'Example:\n\n| student_id | name |\n|---|---|\n| 1 | **Asha** |\n| 2 | Ravi |\n\nDone.';
    const { container } = render(<div>{renderLiteMarkdown(md)}</div>);
    expect(container.querySelector('table')).not.toBeNull();
    expect(container.querySelectorAll('th')).toHaveLength(2);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(screen.getByText('Asha').tagName).toBe('STRONG');
    expect(container.textContent).not.toContain('|');
  });
});

describe('formatClock', () => {
  it('formats minutes and hours', () => {
    expect(formatClock(75)).toBe('1:15');
    expect(formatClock(12495)).toBe('3:28:15');
    expect(formatClock(3600)).toBe('1:00:00');
  });
});
