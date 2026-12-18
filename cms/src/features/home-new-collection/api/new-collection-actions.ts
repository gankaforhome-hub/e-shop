'use server';

import { refresh } from 'next/cache';

import { z } from 'zod';

import { getLocale } from 'next-intl/server';

import { type HomeNewCollection } from '@/entities/home';
import { apiRequest } from '@/shared/api/api-client';
import { statusErrorKey } from '@/shared/api/status-error-key';
import { routes } from '@/shared/config';
import { redirect } from '@/shared/i18n/navigation';

import {
  type NewCollectionErrorKey,
  type NewCollectionInput,
  newCollectionInputSchema,
} from '../model/new-collection.schema';

export type NewCollectionActionResult =
  | { ok: true; entry: HomeNewCollection }
  | {
      ok: false;
      formError?: NewCollectionErrorKey;
      fieldErrors?: Partial<Record<'collectionId', NewCollectionErrorKey>>;
    };

type Failure = Extract<NewCollectionActionResult, { ok: false }>;

const BASE = '/admin/home/new-collections';

/** API errors → form errors; the backend names what is wrong in its 400 message. */
function toFailure(status: number, message = ''): Failure {
  if (status === 400 && message.startsWith('collectionId')) {
    return { ok: false, fieldErrors: { collectionId: 'collectionNotFound' } };
  }
  if (status === 400 && message.includes('media')) {
    return { ok: false, formError: 'mediaNotFound' };
  }
  if (status === 400 && message.startsWith('A shown entry')) {
    return { ok: false, formError: 'incomplete' };
  }
  return {
    ok: false,
    formError: statusErrorKey(status, { 404: 'notFound' }),
  };
}

/** Creates an entry and opens its editor. */
export async function createNewCollectionAction(
  input: NewCollectionInput,
): Promise<NewCollectionActionResult> {
  const parsed = newCollectionInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, formError: 'serverError' };
  }

  const result = await apiRequest<HomeNewCollection>(BASE, {
    method: 'POST',
    json: parsed.data,
  });
  if (!result.ok) {
    return toFailure(result.status, result.message);
  }

  return redirect({
    href: routes.content.homeNewCollectionEntry(result.data.id),
    locale: await getLocale(),
  });
}

/** Saves the whole entry; both languages are sent, so cleared texts are cleared. */
export async function updateNewCollectionAction(
  id: string,
  input: NewCollectionInput,
): Promise<NewCollectionActionResult> {
  const parsed = newCollectionInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, formError: 'serverError' };
  }

  const result = await apiRequest<HomeNewCollection>(
    `${BASE}/${encodeURIComponent(id)}`,
    { method: 'PUT', json: parsed.data },
  );

  return result.ok
    ? { ok: true, entry: result.data }
    : toFailure(result.status, result.message);
}

/** Deletes an entry (its photos stay in the library) and returns to the list. */
export async function deleteNewCollectionAction(
  id: string,
): Promise<NewCollectionActionResult> {
  const result = await apiRequest<void>(`${BASE}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  // Already gone counts as done
  if (!result.ok && result.status !== 404) {
    return toFailure(result.status, result.message);
  }

  return redirect({
    href: routes.content.homeNewCollection,
    locale: await getLocale(),
  });
}

/** Shows one entry on the site (null: none, the static block) and refreshes the list. */
export async function setShownNewCollectionAction(
  id: string | null,
): Promise<{ ok: true } | { ok: false; error: NewCollectionErrorKey }> {
  const parsed = z.string().uuid().nullable().safeParse(id);
  if (!parsed.success) {
    return { ok: false, error: 'serverError' };
  }

  const result = await apiRequest<void>(`${BASE}/shown`, {
    method: 'PUT',
    json: { id: parsed.data },
  });
  if (!result.ok) {
    const failure = toFailure(result.status, result.message);
    return { ok: false, error: failure.formError ?? 'serverError' };
  }

  refresh();
  return { ok: true };
}
