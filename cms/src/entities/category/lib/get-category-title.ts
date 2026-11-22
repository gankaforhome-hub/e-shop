import { type AdminCategory } from '../model/types';

/** The uk title (always present), else the slug. */
export const getCategoryTitle = ({ translations, slug }: AdminCategory) =>
  translations.find(t => t.languageCode === 'uk')?.title ?? slug;
