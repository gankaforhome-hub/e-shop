'use server';

import { getLocale } from 'next-intl/server';

import { type AdminCollection } from '@/entities/collection';
import { apiRequest } from '@/shared/api/api-client';
import { statusErrorKey } from '@/shared/api/status-error-key';
import { routes } from '@/shared/config';
import { redirect } from '@/shared/i18n/navigation';

import {
  COLLECTION_LOCALES,
  collectionInputSchema,
  isTranslationEmpty,
  type CollectionErrorKey,
  type CollectionInput,
} from '../model/collection.schema';

/** Fields a server answer can point at; everything else is a form-level error. */
export type CollectionErrorField = 'slug' | 'skuPrefix' | 'seasonSlug';

export type CollectionActionResult =
  | { ok: true; collection: AdminCollection }
  | {
      ok: false;
      formError?: CollectionErrorKey;
      fieldErrors?: Partial<Record<CollectionErrorField, CollectionErrorKey>>;
    };

type Failure = Extract<CollectionActionResult, { ok: false }>;

/**
 * API errors → form errors. The backend names the field in its message:
 * 409 "slug is already taken" / "skuPrefix is already taken" / "skuPrefix is fixed …" /
 * "No free collection SKU prefix …" / "The collection is used by N banner(s)", 400
 * "seasonSlug: …" and "coverImageId: …".
 */
function toFailure(status: number, message = ''): Failure {
  if (status === 409) {
    if (message === 'skuPrefix is already taken') {
      return { ok: false, fieldErrors: { skuPrefix: 'skuPrefixTaken' } };
    }
    if (message.startsWith('skuPrefix is fixed')) {
      return { ok: false, fieldErrors: { skuPrefix: 'skuPrefixFixed' } };
    }
    if (message.startsWith('No free collection SKU prefix')) {
      return { ok: false, formError: 'skuPrefixExhausted' };
    }
    if (message.startsWith('The collection is used by')) {
      return { ok: false, formError: 'usedInBanners' };
    }
    if (message === 'The collection has products') {
      return { ok: false, formError: 'hasProducts' };
    }
    return { ok: false, fieldErrors: { slug: 'slugTaken' } };
  }
  if (status === 400) {
    if (message.startsWith('seasonSlug')) {
      return { ok: false, fieldErrors: { seasonSlug: 'seasonNotFound' } };
    }
    if (/^coverImageId/.test(message)) {
      return { ok: false, formError: 'mediaNotFound' };
    }
  }
  return {
    ok: false,
    formError: statusErrorKey(status, {
      404: 'notFound',
    }),
  };
}

/** Form input → `CreateCollectionDto` / `UpdateCollectionDto`. An empty en is left out. */
function toRequestBody({
  translations,
  seasonSlug,
  skuPrefix,
  ...core
}: ReturnType<typeof collectionInputSchema.parse>) {
  return {
    ...core,
    skuPrefix: skuPrefix || undefined,
    seasonSlug: seasonSlug || null,
    translations: COLLECTION_LOCALES.filter(
      locale => locale === 'uk' || !isTranslationEmpty(translations[locale]),
    ).map(languageCode => {
      const { metaTitle, metaDescription, ...texts } =
        translations[languageCode];
      return {
        languageCode,
        ...texts,
        metaTitle: metaTitle || null,
        metaDescription: metaDescription || null,
      };
    }),
  };
}

/** Creates a collection and opens its editor. */
export async function createCollectionAction(
  input: CollectionInput,
): Promise<CollectionActionResult> {
  const parsed = collectionInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, formError: 'serverError' };
  }

  const result = await apiRequest<AdminCollection>('/admin/collections', {
    method: 'POST',
    json: toRequestBody(parsed.data),
  });
  if (!result.ok) {
    return toFailure(result.status, result.message);
  }

  return redirect({
    href: routes.catalog.collection(result.data.id),
    locale: await getLocale(),
  });
}

/** Saves the whole form; languages left empty keep their stored text (the API can't delete them). */
export async function updateCollectionAction(
  id: string,
  input: CollectionInput,
): Promise<CollectionActionResult> {
  const parsed = collectionInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, formError: 'serverError' };
  }

  const result = await apiRequest<AdminCollection>(
    `/admin/collections/${encodeURIComponent(id)}`,
    { method: 'PATCH', json: toRequestBody(parsed.data) },
  );

  return result.ok
    ? { ok: true, collection: result.data }
    : toFailure(result.status, result.message);
}

/** Deletes a collection (its images stay in the library) and returns to the list. */
export async function deleteCollectionAction(
  id: string,
): Promise<CollectionActionResult> {
  const result = await apiRequest<void>(
    `/admin/collections/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
  // Already gone counts as done
  if (!result.ok && result.status !== 404) {
    return toFailure(result.status, result.message);
  }

  return redirect({
    href: routes.catalog.collections,
    locale: await getLocale(),
  });
}
