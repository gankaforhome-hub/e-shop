import 'server-only';

import { apiRequest } from './api-client';

export type TranslationProvider = 'azure' | 'deepl';

/** The machine translation set up in the API (Azure or DeepL key); `null`: editors don't see the button. */
export async function getTranslationProvider(): Promise<TranslationProvider | null> {
  const result = await apiRequest<{
    enabled: boolean;
    provider: TranslationProvider | null;
  }>('/admin/translate');
  return result.ok && result.data.enabled ? result.data.provider : null;
}
