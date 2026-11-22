import { getTranslations } from 'next-intl/server';

import { type TopFavorite } from '@/entities/customer';
import { Card } from '@/shared/ui/card';
import { Heading } from '@/shared/ui/heading';
import { Text } from '@/shared/ui/text';

interface TopFavoritesProps {
  items: TopFavorite[];
}

/** The most saved SKUs with the number of customers; no personal data. */
export async function TopFavorites({ items }: TopFavoritesProps) {
  const t = await getTranslations('customers.top');
  const max = items[0]?.count ?? 1;

  return (
    <Card aria-labelledby="top-favorites">
      <div className="flex flex-col gap-1">
        <Heading headingLevel="h2" variant="card" id="top-favorites">
          {t('title')}
        </Heading>
        <Text size="sm" variant="muted">
          {t('description')}
        </Text>
      </div>
      {items.length === 0 ? (
        <Text size="sm" variant="muted">
          {t('empty')}
        </Text>
      ) : (
        <ol className="flex flex-col gap-2">
          {items.map(({ sku, count }) => (
            <li
              key={sku}
              className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm"
            >
              <span className="truncate font-mono text-foreground-emphasis">
                {sku}
              </span>
              <span
                aria-hidden
                className="h-1.5 rounded-full bg-brand/70"
                style={{ width: `${Math.max(4, (count / max) * 100)}%` }}
              />
              <span className="text-muted-foreground tabular-nums">
                <span className="sr-only">{t('count')}: </span>
                {count}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
