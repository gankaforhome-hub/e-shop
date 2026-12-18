import { cacheLife, cacheTag } from 'next/cache';

import 'server-only';

import { backendGet } from '@/shared/api/backend';
import { failOnBuild, logBackendFallback } from '@/shared/api/backend-fallback';
import { toMedia } from '@/shared/api/public-media';
import { cacheTags } from '@/shared/config/cache-tags';
import { type Locale } from '@/shared/i18n/routing';
import { type Media } from '@/shared/types';

import { newCollectionBlockResponseSchema } from '../model/api-types';

/** The home "New collection" block as the CMS set it, localized. */
export type NewCollectionBlockDTO = {
  subtitle: string;
  /** Label before the collection title */
  teaser: string | null;
  collectionSlug: string;
  collectionTitle: string;
  /** `YYYY-MM-DD` */
  releaseDate: string | null;
  leftImage: Media;
  rightImage: Media;
};

/**
 * The block (`GET /home/new-collection`), or `null` when the CMS doesn't show it (404).
 * Tagged `collections`: the backend revalidates it on a block save and on collection or
 * media changes. Strict: API failures throw.
 */
async function loadNewCollectionBlock(
  lang: Locale,
): Promise<NewCollectionBlockDTO | null> {
  'use cache';
  cacheLife('hours');
  cacheTag(cacheTags.collections);

  const result = await backendGet('home/new-collection', {
    searchParams: { lang },
  });
  if (!result.ok) {
    if (result.status === 404) {
      return null;
    }
    throw new Error(`GET /home/new-collection failed with ${result.status}`);
  }

  const block = newCollectionBlockResponseSchema.parse(result.data);
  return {
    subtitle: block.subtitle,
    teaser: block.teaser,
    collectionSlug: block.collection.slug,
    collectionTitle: block.collection.title,
    releaseDate: block.releaseDate,
    leftImage: toMedia(block.leftImage),
    rightImage: toMedia(block.rightImage),
  };
}

/**
 * `loadNewCollectionBlock` that never fails the page: with the API down it returns `null`
 * (the static block shows) and retries within a minute.
 */
export async function getNewCollectionBlock(
  lang: Locale,
): Promise<NewCollectionBlockDTO | null> {
  'use cache';
  cacheTag(cacheTags.collections);

  try {
    const block = await loadNewCollectionBlock(lang);
    cacheLife('hours');
    return block;
  } catch (error) {
    failOnBuild(error);
    logBackendFallback('home new collection', error);
    cacheLife('minutes');
    return null;
  }
}
