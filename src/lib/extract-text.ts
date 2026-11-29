import * as cheerio from 'cheerio';

export function extractReadableText(html: string): string {
  const $ = cheerio.load(html);
  $('script, style').remove();
  return $('body').text().trim();
}
