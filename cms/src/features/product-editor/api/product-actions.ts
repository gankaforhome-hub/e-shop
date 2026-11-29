'use server';

import { getLocale } from 'next-intl/server';

import { type AdminProduct } from '@/entities/product';
import { apiRequest } from '@/shared/api/api-client';
import { routes } from '@/shared/config';
import { redirect } from '@/shared/i18n/navigation';

import {
  productRequestSchema,
  type ProductErrorKey,
  type ProductRequest,
  type PublishIssue,
} from '../model/product.schema';

export type ProductActionFailure = {
  ok: false;
  formError?: ProductErrorKey;
  /** `slug` is the only field the server can point at */
  fieldErrors?: { slug?: ProductErrorKey };
  /** notPublishable: what is missing */
  issues?: PublishIssue[];
  /** skuTaken: the taken SKUs; variantDuplicate: the 1-based variant number */
  detail?: string;
};

export type ProductActionResult =
  { ok: true; product: AdminProduct } | ProductActionFailure;

const PUBLISH_ISSUE_BY_MESSAGE: Record<string, PublishIssue> = {
  'no Ukrainian texts': 'noUk',
  'no image': 'noImage',
  'no active variant': 'noVariant',
  'the category is hidden': 'categoryHidden',
  'the collection is hidden': 'collectionHidden',
};

/**
 * API errors → form errors. The backend names the cause in its message (admin-product.service.ts):
 * the CMS turns the known ones into its own texts and keeps the rest generic.
 */
function toFailure(status: number, message = ''): ProductActionFailure {
  if (status === 409) {
    if (message === 'slug is already taken') {
      return { ok: false, fieldErrors: { slug: 'slugTaken' } };
    }
    if (message.startsWith('SKU already taken: ')) {
      return {
        ok: false,
        formError: 'skuTaken',
        detail: message.slice('SKU already taken: '.length),
      };
    }
    if (message.includes('sent to the CRM')) {
      return { ok: false, formError: 'variantLocked' };
    }
    if (message.includes('no free product number')) {
      return { ok: false, formError: 'noProductNumber' };
    }
    if (message.includes('no free variant number')) {
      return { ok: false, formError: 'noVariantNumber' };
    }
    if (message.includes('can only be archived')) {
      return { ok: false, formError: 'cannotDelete' };
    }
    return { ok: false, formError: 'skuTaken' };
  }
  if (status === 400) {
    const publish = message.match(/^The product can not be published: (.+)$/);
    if (publish?.[1]) {
      return {
        ok: false,
        formError: 'notPublishable',
        issues: publish[1]
          .split(', ')
          .flatMap(text => PUBLISH_ISSUE_BY_MESSAGE[text] ?? []),
      };
    }
    const duplicate = message.match(
      /^variants\.(\d+): another variant has the same attributes/,
    );
    if (duplicate?.[1]) {
      return {
        ok: false,
        formError: 'variantDuplicate',
        detail: String(Number(duplicate[1]) + 1),
      };
    }
    if (message.includes('has no SKU code')) {
      return { ok: false, formError: 'noSkuCode' };
    }
    if (message.startsWith('media')) {
      return { ok: false, formError: 'mediaNotFound' };
    }
  }
  const byStatus: Partial<Record<number, ProductErrorKey>> = {
    401: 'forbidden',
    403: 'forbidden',
    404: 'notFound',
    429: 'tooManyRequests',
  };
  return { ok: false, formError: byStatus[status] ?? 'serverError' };
}

/** Creates a product and opens its editor. */
export async function createProductAction(
  input: ProductRequest,
): Promise<ProductActionResult> {
  const parsed = productRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, formError: 'serverError' };
  }

  const result = await apiRequest<AdminProduct>('/admin/products', {
    method: 'POST',
    json: parsed.data,
  });
  if (!result.ok) {
    return toFailure(result.status, result.message);
  }

  return redirect({
    href: routes.catalog.product(result.data.id),
    locale: await getLocale(),
  });
}

/**
 * Saves the whole form: media, attributes and variants replace the stored lists; a language left
 * empty keeps its stored text (the API can't delete it).
 */
export async function updateProductAction(
  id: string,
  input: ProductRequest,
): Promise<ProductActionResult> {
  const parsed = productRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, formError: 'serverError' };
  }

  const result = await apiRequest<AdminProduct>(
    `/admin/products/${encodeURIComponent(id)}`,
    { method: 'PATCH', json: parsed.data },
  );
  return result.ok
    ? { ok: true, product: result.data }
    : toFailure(result.status, result.message);
}

/** Deletes a never-published product (others are archived) and returns to the list. */
export async function deleteProductAction(
  id: string,
): Promise<ProductActionResult> {
  const result = await apiRequest<void>(
    `/admin/products/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
  // Already gone counts as done
  if (!result.ok && result.status !== 404) {
    return toFailure(result.status, result.message);
  }

  return redirect({
    href: routes.catalog.products,
    locale: await getLocale(),
  });
}

export type CrmPushResult =
  | { ok: true }
  | {
      ok: false;
      error: 'nothingToSend' | 'crmOff' | 'forbidden' | 'serverError';
    };

/** "Send again": the API queues the push at once; the page then refreshes to show the state. */
export async function pushProductToCrmAction(
  id: string,
): Promise<CrmPushResult> {
  const result = await apiRequest<AdminProduct>(
    `/admin/products/${encodeURIComponent(id)}/crm`,
    { method: 'POST' },
  );
  if (result.ok) {
    return { ok: true };
  }
  const error =
    result.status === 400
      ? 'nothingToSend'
      : result.status === 503
        ? 'crmOff'
        : result.status === 401 || result.status === 403
          ? 'forbidden'
          : 'serverError';
  return { ok: false, error };
}
