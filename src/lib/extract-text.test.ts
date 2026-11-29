import { describe, it, expect } from 'vitest';
import { extractReadableText } from './extract-text';

describe('extractReadableText', () => {
  it('strips tags and scripts, returning visible text only', () => {
    const html = '<html><body><script>evil()</script><h1>Senior Engineer</h1><p>5+ years required.</p></body></html>';
    const text = extractReadableText(html);
    expect(text).toContain('Senior Engineer');
    expect(text).toContain('5+ years required.');
    expect(text).not.toContain('evil()');
  });
});
