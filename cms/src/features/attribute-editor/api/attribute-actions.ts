'use server';

import { type Attribute } from '@/entities/product';
import { apiRequest } from '@/shared/api/api-client';

import {
  ATTRIBUTE_KEY_PATTERN,
  attributeFormSchema,
  type AttributeErrorKey,
  type AttributeFormInput,
  toLabels,
  valueFormSchema,
  type ValueFormInput,
} from '../model/attribute.schema';

export type AttributeFailure = {
  ok: false;
  error: AttributeErrorKey;
  field?: 'key' | 'valueKey' | 'unit' | 'type';
};

export type AttributeActionResult =
  { ok: true; attribute: Attribute } | AttributeFailure;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const byStatus: Partial<Record<number, AttributeErrorKey>> = {
  401: 'forbidden',
  403: 'forbidden',
  404: 'notFound',
  429: 'tooManyRequests',
};

/** API answer → a form error; the Nest message tells the 400 / 409 cases apart. */
function toFailure(status: number, message?: string): AttributeFailure {
  const text = message ?? '';
  if (status === 409) {
    if (text.startsWith('valueKey')) {
      return { ok: false, error: 'valueKeyTaken', field: 'valueKey' };
    }
    if (text.startsWith('key')) {
      return { ok: false, error: 'keyTaken', field: 'key' };
    }
    if (text.startsWith('Products of the category')) {
      return { ok: false, error: 'categoryInUse' };
    }
    return { ok: false, error: 'inUse' };
  }
  if (status === 400) {
    if (text.includes('unit')) {
      return { ok: false, error: 'unitNotNumber', field: 'unit' };
    }
    if (text.includes('variant attribute')) {
      return { ok: false, error: 'variantType', field: 'type' };
    }
    if (text.includes('every')) {
      return { ok: false, error: 'staleOrder' };
    }
    return { ok: false, error: 'serverError' };
  }
  return { ok: false, error: byStatus[status] ?? 'serverError' };
}

const keyPath = (key: string) => `/admin/attributes/${encodeURIComponent(key)}`;

const isKey = (key: string) => ATTRIBUTE_KEY_PATTERN.test(key);

async function send(
  path: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  json?: unknown,
): Promise<AttributeActionResult> {
  const result = await apiRequest<Attribute>(
    path,
    method === 'DELETE' ? { method } : { method, json },
  );
  return result.ok
    ? { ok: true, attribute: result.data }
    : toFailure(result.status, result.message);
}

export async function createAttributeAction(
  input: AttributeFormInput,
): Promise<AttributeActionResult> {
  const parsed = attributeFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: 'serverError' };
  }
  const { key, type, level, unit, isFilterable, names } = parsed.data;
  return send('/admin/attributes', 'POST', {
    key,
    type,
    level,
    ...(unit && { unit }),
    isFilterable,
    names: toLabels(names),
  });
}

/** Names, unit and the filter switch: key, type and level never change. */
export async function updateAttributeAction(
  key: string,
  input: AttributeFormInput,
): Promise<AttributeActionResult> {
  const parsed = attributeFormSchema.safeParse(input);
  if (!parsed.success || !isKey(key)) {
    return { ok: false, error: 'serverError' };
  }
  const { unit, isFilterable, names } = parsed.data;
  return send(keyPath(key), 'PATCH', {
    ...(parsed.data.type === 'NUMBER' && { unit: unit || null }),
    isFilterable,
    names: toLabels(names),
  });
}

/** Deletes an unused attribute; the API answers 409 while products store it. */
export async function deleteAttributeAction(
  key: string,
): Promise<{ ok: true } | AttributeFailure> {
  if (!isKey(key)) {
    return { ok: false, error: 'notFound' };
  }
  const result = await apiRequest<void>(keyPath(key), { method: 'DELETE' });
  if (result.ok || result.status === 404) {
    return { ok: true };
  }
  return toFailure(result.status, result.message);
}

export async function createValueAction(
  key: string,
  input: ValueFormInput,
): Promise<AttributeActionResult> {
  const parsed = valueFormSchema.safeParse(input);
  if (!parsed.success || !isKey(key)) {
    return { ok: false, error: 'serverError' };
  }
  const { valueKey, swatch, labels } = parsed.data;
  return send(`${keyPath(key)}/values`, 'POST', {
    valueKey,
    ...(swatch && { swatch }),
    labels: toLabels(labels),
  });
}

/** Labels and swatch: the value key is what products store, it never changes. */
export async function updateValueAction(
  key: string,
  id: string,
  input: ValueFormInput,
): Promise<AttributeActionResult> {
  const parsed = valueFormSchema.safeParse(input);
  if (!parsed.success || !isKey(key) || !UUID_PATTERN.test(id)) {
    return { ok: false, error: 'serverError' };
  }
  return send(`${keyPath(key)}/values/${id}`, 'PATCH', {
    swatch: parsed.data.swatch || null,
    labels: toLabels(parsed.data.labels),
  });
}

export async function deleteValueAction(
  key: string,
  id: string,
): Promise<AttributeActionResult> {
  if (!isKey(key) || !UUID_PATTERN.test(id)) {
    return { ok: false, error: 'notFound' };
  }
  return send(`${keyPath(key)}/values/${id}`, 'DELETE');
}

/** Every value id in the new order; a stale list (a value added or removed meanwhile) is 400. */
export async function reorderValuesAction(
  key: string,
  ids: string[],
): Promise<AttributeActionResult> {
  if (
    !isKey(key) ||
    ids.length === 0 ||
    ids.length > 200 ||
    ids.some(id => !UUID_PATTERN.test(id))
  ) {
    return { ok: false, error: 'serverError' };
  }
  return send(`${keyPath(key)}/values/order`, 'PATCH', { ids });
}

/** The attributes of a category in form and filter order (replaces the list). */
export async function setCategoryAttributesAction(
  categoryId: string,
  keys: string[],
): Promise<{ ok: true } | AttributeFailure> {
  if (
    !UUID_PATTERN.test(categoryId) ||
    keys.length > 100 ||
    keys.some(key => !isKey(key))
  ) {
    return { ok: false, error: 'serverError' };
  }
  const result = await apiRequest<Attribute[]>(
    `/admin/attributes/categories/${categoryId}`,
    { method: 'PUT', json: { keys } },
  );
  return result.ok ? { ok: true } : toFailure(result.status, result.message);
}

/** Every attribute key in the new order; a stale list (an attribute added or removed meanwhile) is 400. */
export async function reorderAttributesAction(
  keys: string[],
): Promise<{ ok: true } | AttributeFailure> {
  if (keys.length === 0 || keys.length > 100 || keys.some(key => !isKey(key))) {
    return { ok: false, error: 'serverError' };
  }
  const result = await apiRequest<Attribute[]>('/admin/attributes/order', {
    method: 'PATCH',
    json: { keys },
  });
  return result.ok ? { ok: true } : toFailure(result.status, result.message);
}
