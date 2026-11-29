import { getTranslations } from 'next-intl/server';

import { ATTRIBUTE_UNITS, type Attribute } from '@/entities/product';
import { routes } from '@/shared/config';
import { AppLink } from '@/shared/ui/app-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { Text } from '@/shared/ui/text';

interface AttributesTableProps {
  attributes: Attribute[];
  /** Category id → uk title, for the "Categories" column. */
  categoryTitles: Readonly<Record<string, string>>;
}

const head = 'px-3 py-2.5 text-left text-xs font-medium text-muted-foreground';
const cell = 'px-3 py-2.5 align-middle';

const nameOf = (attribute: Attribute, locale: 'uk' | 'en') =>
  attribute.names.find(name => name.languageCode === locale)?.text;

const unitOf = (attribute: Attribute) =>
  ATTRIBUTE_UNITS.find(unit => unit === attribute.unit);

/** The attribute dictionary in its order (product page specifications, variant options). */
export async function AttributesTable({
  attributes,
  categoryTitles,
}: AttributesTableProps) {
  const t = await getTranslations('attributes');

  if (attributes.length === 0) {
    return (
      <EmptyState
        icon="attributes"
        title={t('empty.title')}
        description={t('empty.description')}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Text size="sm" variant="muted">
        {t('total', { count: attributes.length })}
      </Text>
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
        <table className="w-full min-w-3xl border-collapse text-sm">
          <thead className="border-b border-border">
            <tr>
              <th scope="col" className={head}>
                {t('table.attribute')}
              </th>
              <th scope="col" className={head}>
                {t('table.type')}
              </th>
              <th scope="col" className={head}>
                {t('table.values')}
              </th>
              <th scope="col" className={head}>
                {t('table.categories')}
              </th>
              <th scope="col" className={head}>
                {t('table.usage')}
              </th>
            </tr>
          </thead>
          <tbody>
            {attributes.map(attribute => {
              const en = nameOf(attribute, 'en');
              const unit = unitOf(attribute);
              const categories = attribute.categories
                .map(link => categoryTitles[link.categoryId])
                .filter(Boolean);
              return (
                <tr
                  key={attribute.key}
                  className="border-b border-border last:border-b-0 hover:bg-accent/40"
                >
                  <td className={cell}>
                    <AppLink
                      href={routes.catalog.attribute(attribute.key)}
                      className="flex flex-col gap-0.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="font-medium text-foreground-emphasis">
                        {nameOf(attribute, 'uk') ?? attribute.key}
                        {en ? (
                          <span
                            className="font-normal text-muted-foreground"
                            lang="en"
                          >
                            {' · '}
                            {en}
                          </span>
                        ) : null}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {attribute.key}
                      </span>
                    </AppLink>
                  </td>
                  <td className={cell}>
                    <span className="flex flex-col gap-0.5">
                      <span>
                        {t(`types.${attribute.type}`)}
                        {unit ? `, ${t(`units.${unit}`)}` : ''}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t(`levels.${attribute.level}`)}
                        {attribute.isFilterable
                          ? ` · ${t('table.filter')}`
                          : ''}
                      </span>
                    </span>
                  </td>
                  <td className={cell}>
                    <span className="flex flex-wrap items-center gap-1">
                      {attribute.values.slice(0, 8).map(value =>
                        value.swatch ? (
                          <span
                            key={value.id}
                            title={value.valueKey}
                            aria-hidden="true"
                            className="size-4 rounded-full border border-border"
                            // A data colour from the CMS, not a design token
                            style={{ backgroundColor: value.swatch }}
                          />
                        ) : null,
                      )}
                      <span className="text-muted-foreground">
                        {attribute.type === 'ENUM' ||
                        attribute.type === 'MULTI_ENUM'
                          ? t('table.valueCount', {
                              count: attribute.values.length,
                            })
                          : '—'}
                      </span>
                    </span>
                  </td>
                  <td className={`${cell} max-w-64`}>
                    {categories.length > 0 ? categories.join(', ') : '—'}
                  </td>
                  <td className={`${cell} tabular-nums`}>
                    {attribute.usageCount}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
