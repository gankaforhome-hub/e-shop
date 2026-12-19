import { readFile } from 'node:fs/promises';
import path from 'node:path';

import 'server-only';

//INFO Staff guides are Markdown files in `cms/content/guide/` (Ukrainian; the staff work in it).
//INFO `outputFileTracingIncludes` in next.config.ts ships them with the server output.

const GUIDE_DIR = path.join(process.cwd(), 'content', 'guide');
const TITLE_LINE = /^#\s+(.+)\r?\n/;

export type Guide = { title: string; body: string };

/** Reads a guide; the leading `# Title` line becomes `title`. */
export async function getGuide(name: 'catalog'): Promise<Guide> {
  // trimStart() also drops a UTF-8 BOM
  const source = (
    await readFile(path.join(GUIDE_DIR, `${name}.md`), 'utf8')
  ).trimStart();
  const match = TITLE_LINE.exec(source);
  return match?.[1]
    ? { title: match[1].trim(), body: source.slice(match[0].length) }
    : { title: '', body: source };
}
