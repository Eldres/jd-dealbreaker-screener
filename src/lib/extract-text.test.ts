import { describe, it, expect } from 'vitest';
import { extractReadableText } from './extract-text';

// "Visible text" here is a heuristic: script/style, template, noscript, [hidden],
// [aria-hidden="true"], and inline display:none are removed. Stylesheet-based hiding is not detected.
describe('extractReadableText', () => {
  it('strips tags and scripts, returning visible text only', () => {
    const html = '<html><body><script>evil()</script><h1>Senior Engineer</h1><p>5+ years required.</p></body></html>';
    const text = extractReadableText(html);
    expect(text).toContain('Senior Engineer');
    expect(text).toContain('5+ years required.');
    expect(text).not.toContain('evil()');
  });

  it('removes common hidden-content cases (inline display:none, hidden, aria-hidden, template, noscript)', () => {
    const html = `<html><body>
      <p>Visible requirement.</p>
      <div style="display:none">HIDDEN_INLINE_NONE</div>
      <div style="display: none">HIDDEN_INLINE_NONE_SPACED</div>
      <div hidden>HIDDEN_ATTR</div>
      <div aria-hidden="true">HIDDEN_ARIA</div>
      <template>HIDDEN_TEMPLATE</template>
      <noscript>HIDDEN_NOSCRIPT</noscript>
    </body></html>`;
    const text = extractReadableText(html);
    expect(text).toContain('Visible requirement.');
    expect(text).not.toContain('HIDDEN_INLINE_NONE');
    expect(text).not.toContain('HIDDEN_INLINE_NONE_SPACED');
    expect(text).not.toContain('HIDDEN_ATTR');
    expect(text).not.toContain('HIDDEN_ARIA');
    expect(text).not.toContain('HIDDEN_TEMPLATE');
    expect(text).not.toContain('HIDDEN_NOSCRIPT');
  });
});
