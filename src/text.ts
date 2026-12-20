/** Splits CMS text into paragraphs on blank lines; empty or missing text gives none. */
export function paragraphs(text: string | undefined): string[] {
  return (text ?? '').split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
}
