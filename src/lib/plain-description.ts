/**
 * Turns a MangaDex description (markdown, usually ending in a block of links)
 * into plain paragraphs. Everything from the first horizontal rule or a
 * "Links:" heading onwards is dropped.
 */
export function plainDescription(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const end = lines.findIndex(
    (line) => /^\s*([-*_])(\s*\1){2,}\s*$/.test(line) || /^[\s*_#]*links?\s*:?[\s*_]*$/i.test(line),
  );
  // A rule on the first line would drop everything, so only cut after some text.
  const body = end > 0 ? lines.slice(0, end) : lines;

  return body
    .join('\n')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|[^\w*])\*(\S(?:.*?\S)?)\*(?!\w)/gm, '$1$2')
    .replace(/(^|\W)_(\S(?:.*?\S)?)_(?!\w)/gm, '$1$2')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
