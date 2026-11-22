import { SLUG_MAX_LENGTH, toSlug } from './to-slug';

/** Another entity of the same kind: its slug and its title per language. */
export interface SlugSibling {
  slug: string;
  titles: Record<string, string>;
}

interface SluggedEntity {
  id: string;
  slug: string;
  translations: readonly { languageCode: string; title: string }[];
}

/** The other entities of a list (all but `exceptId`), for slug and title checks in a form. */
export function toSlugSiblings(
  items: readonly SluggedEntity[],
  exceptId?: string,
): SlugSibling[] {
  return items
    .filter(item => item.id !== exceptId)
    .map(({ slug, translations }) => ({
      slug,
      titles: Object.fromEntries(
        translations.map(({ languageCode, title }) => [languageCode, title]),
      ),
    }));
}

/** `base`, or `base-2`, `base-3`… when another entity has it. */
export function freeSlug(base: string, siblings: readonly SlugSibling[]) {
  const taken = new Set(siblings.map(item => item.slug));
  if (!base || !taken.has(base)) {
    return base;
  }
  for (let index = 2; ; index += 1) {
    const suffix = `-${index}`;
    const candidate = `${base.slice(0, SLUG_MAX_LENGTH - suffix.length).replace(/-+$/, '')}${suffix}`;
    if (!taken.has(candidate)) {
      return candidate;
    }
  }
}

/** Slug proposal: from the English title when there is one, else from the Ukrainian one. */
export function proposeSlug(
  titles: { uk: string; en: string },
  siblings: readonly SlugSibling[],
) {
  return freeSlug(toSlug(titles.en.trim() || titles.uk), siblings);
}

const normalizeTitle = (title: string) =>
  title.trim().replace(/\s+/g, ' ').toLocaleLowerCase();

/** Another entity already has this title in this language (case and spaces ignored). */
export function hasSameTitle(
  title: string,
  languageCode: string,
  siblings: readonly SlugSibling[],
) {
  const wanted = normalizeTitle(title);
  return (
    wanted !== '' &&
    siblings.some(
      item => normalizeTitle(item.titles[languageCode] ?? '') === wanted,
    )
  );
}
