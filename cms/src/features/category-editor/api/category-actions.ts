'use server';

import { getLocale } from 'next-intl/server';

import { type AdminCategory } from '@/entities/category';
import { apiRequest } from '@/shared/api/api-client';
import { routes } from '@/shared/config';
import { redirect } from '@/shared/i18n/navigation';

import {
  CATEGORY_LOCALES,
  categoryInputSchema,
  isTranslationEmpty,
  type CategoryErrorKey,
  type CategoryInput,
} from '../model/category.schema';

/** Fields a server answer can point at; everything else is a form-level error. */
export type CategoryErrorField = 'slug' | 'externalCategoryId' | 'skuCode';

export type CategoryActionResult =
  | { ok: true; category: AdminCategory }
  | {
      ok: false;
      formError?: CategoryErrorKey;
      fieldErrors?: Partial<Record<CategoryErrorField, CategoryErrorKey>>;
    };

type Failure = Extract<CategoryActionResult, { ok: false }>;

/**
 * API errors → form errors. The backend names the cause in its message: 409 "slug is already
 * taken" / "This CRM category is linked to another category", 400 "imageId: …" /
 * "externalCategoryId: …".
 */
function toFailure(status: number, message = ''): Failure {
  if (status === 409) {
    if (message === 'skuCode is already taken') {
      return { ok: false, fieldErrors: { skuCode: 'skuCodeTaken' } };
    }
    if (message.startsWith('skuCode is fixed')) {
      return { ok: false, fieldErrors: { skuCode: 'skuCodeFixed' } };
    }
    if (message === 'The category has products') {
      return { ok: false, formError: 'hasProducts' };
    }
    return message.startsWith('This CRM category')
      ? { ok: false, fieldErrors: { externalCategoryId: 'externalTaken' } }
      : { ok: false, fieldErrors: { slug: 'slugTaken' } };
  }
  if (status === 400) {
    if (message.startsWith('externalCategoryId')) {
      return {
        ok: false,
        fieldErrors: { externalCategoryId: 'externalNotFound' },
      };
    }
    if (message.startsWith('imageId')) {
      return { ok: false, formError: 'mediaNotFound' };
    }
  }
  const byStatus: Partial<Record<number, CategoryErrorKey>> = {
    401: 'forbidden',
    403: 'forbidden',
    404: 'notFound',
    429: 'tooManyRequests',
  };
  return { ok: false, formError: byStatus[status] ?? 'serverError' };
}

/** Form input → `CreateCategoryDto` / `UpdateCategoryDto`. An empty en is left out. */
function toRequestBody({
  translations,
  externalCategoryId,
  skuCode,
  ...core
}: ReturnType<typeof categoryInputSchema.parse>) {
  const orNull = (value: string) => value || null;
  return {
    ...core,
    externalCategoryId: orNull(externalCategoryId),
    skuCode: orNull(skuCode),
    translations: CATEGORY_LOCALES.filter(
      locale => locale === 'uk' || !isTranslationEmpty(translations[locale]),
    ).map(languageCode => {
      const { imageAlt, care, metaTitle, metaDescription, ...texts } =
        translations[languageCode];
      return {
        languageCode,
        ...texts,
        imageAlt: orNull(imageAlt),
        care: orNull(care),
        metaTitle: orNull(metaTitle),
        metaDescription: orNull(metaDescription),
      };
    }),
  };
}

/** Creates a category and opens its editor. */
export async function createCategoryAction(
  input: CategoryInput,
): Promise<CategoryActionResult> {
  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, formError: 'serverError' };
  }

  const result = await apiRequest<AdminCategory>('/admin/categories', {
    method: 'POST',
    json: toRequestBody(parsed.data),
  });
  if (!result.ok) {
    return toFailure(result.status, result.message);
  }

  return redirect({
    href: routes.catalog.category(result.data.id),
    locale: await getLocale(),
  });
}

/** Saves the whole form; a language left empty keeps its stored text (the API can't delete it). */
export async function updateCategoryAction(
  id: string,
  input: CategoryInput,
): Promise<CategoryActionResult> {
  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, formError: 'serverError' };
  }

  const result = await apiRequest<AdminCategory>(
    `/admin/categories/${encodeURIComponent(id)}`,
    { method: 'PATCH', json: toRequestBody(parsed.data) },
  );

  return result.ok
    ? { ok: true, category: result.data }
    : toFailure(result.status, result.message);
}

/**
 * Sends the category to the CRM: saving an active one does it by itself, this retries after a CRM
 * failure or sends a hidden one. 502: the CRM failed; 503: no CRM configured.
 */
export async function pushCategoryToCrmAction(
  id: string,
): Promise<CategoryActionResult> {
  const result = await apiRequest<AdminCategory>(
    `/admin/categories/${encodeURIComponent(id)}/crm`,
    { method: 'POST' },
  );
  if (result.ok) {
    return { ok: true, category: result.data };
  }
  if (result.status === 502) {
    return { ok: false, formError: 'crmFailed' };
  }
  if (result.status === 503) {
    return { ok: false, formError: 'crmOff' };
  }
  return toFailure(result.status, result.message);
}

/** Deletes a category (its image stays in the library) and returns to the list. */
export async function deleteCategoryAction(
  id: string,
): Promise<CategoryActionResult> {
  const result = await apiRequest<void>(
    `/admin/categories/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
  // Already gone counts as done
  if (!result.ok && result.status !== 404) {
    return toFailure(result.status, result.message);
  }

  return redirect({
    href: routes.catalog.categories,
    locale: await getLocale(),
  });
}
