'use server';

import { z } from 'zod';

import { apiRequest } from '@/shared/api/api-client';

export type TranslateResult =
  | { ok: true; texts: string[] }
  | { ok: false; error: 'quota' | 'off' | 'failed' };

const textsSchema = z.array(z.string().max(5000)).min(1).max(70);

/** Ukrainian texts → English drafts (`POST /admin/translate`, DeepL), same order. */
export async function translateTextsAction(
  texts: string[],
): Promise<TranslateResult> {
  const parsed = textsSchema.safeParse(texts);
  if (!parsed.success) {
    return { ok: false, error: 'failed' };
  }
  const result = await apiRequest<{ texts: string[] }>('/admin/translate', {
    method: 'POST',
    json: { texts: parsed.data },
  });
  if (result.ok) {
    return { ok: true, texts: result.data.texts };
  }
  if (result.status === 503) {
    return {
      ok: false,
      error: result.message?.includes('quota') ? 'quota' : 'off',
    };
  }
  return { ok: false, error: 'failed' };
}
