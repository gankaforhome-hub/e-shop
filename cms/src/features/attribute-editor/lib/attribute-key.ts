import { toSlug } from '@/shared/lib/slug';

const KEY_MAX_LENGTH = 50;

/**
 * A name → an attribute key in camelCase (`ATTRIBUTE_KEY_PATTERN`): "Diameter, cm" → `diameterCm`,
 * "Об'єм" → `obiem` (Ukrainian transliteration, like slugs). `''` when nothing Latin is left.
 */
export function toAttributeKey(name: string): string {
  const words = toSlug(name).split('-').filter(Boolean);
  // A key starts with a letter: leading numbers are dropped
  while (words[0] && !/^[a-z]/.test(words[0])) {
    words.shift();
  }
  return words
    .map((word, index) =>
      index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join('')
    .slice(0, KEY_MAX_LENGTH);
}

/** `base`, else `base2`, `base3`… — the first one no other attribute has. */
export function freeAttributeKey(base: string, taken: ReadonlySet<string>) {
  if (!base || !taken.has(base)) {
    return base;
  }
  for (let n = 2; ; n++) {
    const suffix = String(n);
    const key = `${base.slice(0, KEY_MAX_LENGTH - suffix.length)}${suffix}`;
    if (!taken.has(key)) {
      return key;
    }
  }
}
