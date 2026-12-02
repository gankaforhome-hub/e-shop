import { type CategorySlug } from '@/shared/config/routes';
import { type Media } from '@/shared/types';

/** Category resolved for one locale (`GET /categories?lang=`, `uk` fallback). */
export type CategoryDTO = {
  id: string;
  slug: CategorySlug;
  sortOrder: number;
  title: string;
  description: string;
  /** `null` until the CMS sets one: the category stays in the catalog, not on the home list. */
  image: Media | null;
  /** "Care and use" of its products without a text of their own */
  care: string | null;
  seo: { title: string; description: string };
};
