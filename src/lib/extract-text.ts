import * as cheerio from 'cheerio';

// Heuristic, not CSS-aware: cheerio applies no stylesheets, so only the common hidden-content cases are removed.
// Stylesheet-based hiding (e.g. a class rule with display:none) is NOT detected.
const NON_VISIBLE_SELECTOR = [
  'script',
  'style',
  'template',
  'noscript',
  '[hidden]',
  '[aria-hidden="true"]',
  '[style*="display:none"]',
  '[style*="display: none"]',
].join(', ');

export function extractReadableText(html: string): string {
  const $ = cheerio.load(html);
  $(NON_VISIBLE_SELECTOR).remove();
  return $('body').text().trim();
}
