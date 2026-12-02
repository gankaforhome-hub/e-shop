import { cacheLife, cacheTag } from 'next/cache';

import 'server-only';

import { backendGet } from '@/shared/api/backend';
import { failOnBuild, logBackendFallback } from '@/shared/api/backend-fallback';
import { toMedia } from '@/shared/api/public-media';
import { cacheTags } from '@/shared/config/cache-tags';
import { type Locale } from '@/shared/i18n/routing';

import { categoryListResponseSchema } from '../model/api-types';
import { type CategoryDTO } from '../model/category.dto';

/**
 * Active categories flattened for `lang` (the API falls back to `uk`), in CMS
 * `sortOrder`. Strict: API failures throw (a stale entry keeps being served).
 */
async function loadCategories(lang: Locale): Promise<CategoryDTO[]> {
  'use cache';
  cacheLife('hours');
  cacheTag(cacheTags.categories);

  const result = await backendGet('categories', { searchParams: { lang } });
  if (!result.ok) {
    throw new Error(`GET /categories failed with ${result.status}`);
  }

  return categoryListResponseSchema
    .parse(result.data)
    .map(({ image, care, metaTitle, metaDescription, ...category }) => ({
      ...category,
      image: image && toMedia(image),
      care: care ?? null,
      seo: { title: metaTitle, description: metaDescription },
    }));
}

/**
 * `loadCategories` that never fails the page: with the API down it returns
 * `[]` (catalog and home list show their empty state) and retries within a minute.
 */
export async function getCategories(lang: Locale): Promise<CategoryDTO[]> {
  'use cache';
  cacheTag(cacheTags.categories);

  try {
    const categories = await loadCategories(lang);
    cacheLife('hours');
    return categories;
  } catch (error) {
    failOnBuild(error);
    logBackendFallback('categories', error);
    cacheLife('minutes');
    return [];
  }
}
