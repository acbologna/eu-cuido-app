/** Interpreta a formatação de mensageiro (*negrito*, _itálico_, ~riscado~) em segmentos. */
export interface TextSegment {
  text: string;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
}

const TOKEN = /(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~)/g;

export function parseRichLine(line: string): TextSegment[] {
  const out: TextSegment[] = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ text: line.slice(last, idx) });
    const raw = m[0];
    const inner = raw.slice(1, -1);
    out.push({ text: inner, bold: raw[0] === '*', italic: raw[0] === '_', strike: raw[0] === '~' });
    last = idx + raw.length;
  }
  if (last < line.length) out.push({ text: line.slice(last) });
  return out;
}

export function parseRichText(text: string): TextSegment[][] {
  return text.split('\n').map(parseRichLine);
}
