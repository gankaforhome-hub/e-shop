import { getLocale, getTranslations } from 'next-intl/server';

import { getLinkTargetTitle } from '@/entities/banner';
import { type HomeNewCollection } from '@/entities/home';
import { routes } from '@/shared/config';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Text } from '@/shared/ui/text';
import { Thumbnail } from '@/shared/ui/thumbnail';

import { ShowNewCollectionButton } from './show-new-collection-button';
import { NEW_COLLECTION_LOCALES } from '../model/new-collection.schema';

// Smallest stored width that stays sharp in the 80 px preview on dense screens
const PREVIEW_MIN_WIDTH = 160;

const isComplete = (entry: HomeNewCollection) =>
  Boolean(entry.collection && entry.leftImage && entry.rightImage) &&
  NEW_COLLECTION_LOCALES.every(
    locale =>
      entry.translations.find(text => text.languageCode === locale)?.subtitle,
  );

/** Entries of the "New collection" block: the shown one first, then drafts (newest first). */
export async function NewCollectionsList({
  entries,
}: {
  entries: HomeNewCollection[];
}) {
  const [t, locale] = await Promise.all([
    getTranslations('home.newCollection'),
    getLocale(),
  ]);

  return (
    <ul className="flex flex-col gap-3">
      {entries.map(entry => {
        const preview =
          entry.leftImage?.variants.find(
            variant => variant.width >= PREVIEW_MIN_WIDTH,
          ) ?? entry.leftImage?.variants.at(-1);
        const subtitle = entry.translations.find(
          text => text.languageCode === 'uk',
        )?.subtitle;
        const status = entry.live
          ? 'live'
          : entry.isActive
            ? 'chosenNotLive'
            : 'draft';

        return (
          <li
            key={entry.id}
            className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-card sm:flex-row sm:items-center"
          >
            <Thumbnail
              src={preview?.publicUrl}
              objectPosition={entry.leftImage?.objectPosition}
              fallback="collections"
              className="aspect-square w-20 shrink-0"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Text size="base" weight="semibold" variant="emphasis">
                {entry.collection
                  ? getLinkTargetTitle(entry.collection, locale)
                  : t('noCollection')}
              </Text>
              {subtitle ? (
                <Text size="sm" variant="muted" className="truncate">
                  {subtitle}
                </Text>
              ) : null}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Text
                  as="span"
                  size="xs"
                  weight="medium"
                  variant={status === 'live' ? 'brand' : 'muted'}
                >
                  {t(`status.${status}`)}
                </Text>
                {entry.releaseDate ? (
                  <Text as="span" size="xs" variant="muted">
                    {t('releaseOn', {
                      date: new Date(
                        `${entry.releaseDate}T00:00:00Z`,
                      ).toLocaleDateString(locale, { timeZone: 'UTC' }),
                    })}
                  </Text>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap items-start gap-2 sm:justify-end">
              <ShowNewCollectionButton
                id={entry.id}
                isActive={entry.isActive}
                complete={isComplete(entry)}
              />
              <Button asChild variant="outline">
                <AppLink href={routes.content.homeNewCollectionEntry(entry.id)}>
                  {t('edit')}
                </AppLink>
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
