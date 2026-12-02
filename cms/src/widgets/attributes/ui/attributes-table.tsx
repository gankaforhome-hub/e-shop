'use client';

import { useState } from 'react';

import { useTranslations } from 'next-intl';

import { ATTRIBUTE_UNITS, type Attribute } from '@/entities/product';
import { routes } from '@/shared/config';
import { cn } from '@/shared/lib/utils';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { Icon } from '@/shared/ui/icon';
import { Input } from '@/shared/ui/input';
import { Text } from '@/shared/ui/text';

interface AttributesTableProps {
  attributes: Attribute[];
  /** Category id → uk title, for the "Categories" column. */
  categoryTitles: Readonly<Record<string, string>>;
}

const head = 'px-3 py-2.5 text-left text-xs font-medium text-muted-foreground';
const cell = 'px-3 py-2.5 align-middle';
/** Detail columns on a wide list; on a narrow one the type line moves under the name. */
const wide = 'hidden @3xl:table-cell';

const nameOf = (attribute: Attribute, locale: 'uk' | 'en') =>
  attribute.names.find(name => name.languageCode === locale)?.text;

const unitOf = (attribute: Attribute) =>
  ATTRIBUTE_UNITS.find(unit => unit === attribute.unit);

type SortKey = 'name' | 'usage';
type Sort = { key: SortKey; dir: 'asc' | 'desc' } | null;

/** Case-, apostrophe- and spacing-insensitive text for the search. */
const normalize = (text: string) =>
  text
    .toLocaleLowerCase('uk')
    .replace(/[’'`ʼ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * The attribute dictionary. Without a sort it is in the dictionary order (product page
 * specifications, variant options); the search and the column sorts are views only, in the
 * browser (the whole dictionary is loaded), and change nothing.
 */
export function AttributesTable({
  attributes,
  categoryTitles,
}: AttributesTableProps) {
  const t = useTranslations('attributes');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>(null);

  if (attributes.length === 0) {
    return (
      <EmptyState
        icon="attributes"
        title={t('empty.title')}
        description={t('empty.description')}
      />
    );
  }

  const needle = normalize(query);
  const found = needle
    ? attributes.filter(attribute =>
        [attribute.key, ...attribute.names.map(name => name.text)].some(text =>
          normalize(text).includes(needle),
        ),
      )
    : attributes;
  const shown = sort
    ? found.toSorted((a, b) => {
        const order =
          sort.key === 'usage'
            ? a.usageCount - b.usageCount
            : (nameOf(a, 'uk') ?? a.key).localeCompare(
                nameOf(b, 'uk') ?? b.key,
                'uk',
              );
        return sort.dir === 'asc' ? order : -order;
      })
    : found;

  // First click: names A–Z, usage most used first; again: the other way
  const toggleSort = (key: SortKey) =>
    setSort(current =>
      current?.key === key
        ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: key === 'usage' ? 'desc' : 'asc' },
    );

  const sortable = (key: SortKey, label: string, className = '') => {
    const active = sort?.key === key;
    return (
      <th
        scope="col"
        className={cn(head, className)}
        aria-sort={
          active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined
        }
      >
        <button
          type="button"
          onClick={() => toggleSort(key)}
          className={cn(
            'group/sort inline-flex items-center gap-1 rounded-sm underline-offset-4 outline-none hover:text-foreground-emphasis hover:underline focus-visible:ring-2 focus-visible:ring-ring',
            active && 'text-foreground-emphasis',
          )}
        >
          {label}
          <Icon
            name={
              !active ? 'sort' : sort.dir === 'asc' ? 'arrow-up' : 'arrow-down'
            }
            className={cn(
              'size-3.5',
              !active &&
                'opacity-50 transition-opacity group-hover/sort:opacity-100',
            )}
          />
          <span className="sr-only">{t('table.sortBy')}</span>
        </button>
      </th>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder={t('table.searchPlaceholder')}
          aria-label={t('table.search')}
          maxLength={100}
          className="w-full sm:w-72"
        />
        {query || sort ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setQuery('');
              setSort(null);
            }}
          >
            <Icon name="close" />
            {t('table.reset')}
          </Button>
        ) : null}
        <Text size="sm" variant="muted" role="status" className="sm:ml-auto">
          {needle
            ? t('table.found', {
                count: shown.length,
                total: attributes.length,
              })
            : t('total', { count: attributes.length })}
        </Text>
      </div>
      <div className="@container overflow-x-auto rounded-xl border border-border bg-card shadow-card">
        <table className="w-full border-collapse text-sm">
          <thead className="border-b border-border">
            <tr>
              {sortable('name', t('table.attribute'))}
              <th scope="col" className={cn(head, wide)}>
                {t('table.type')}
              </th>
              <th scope="col" className={cn(head, wide)}>
                {t('table.values')}
              </th>
              <th scope="col" className={cn(head, wide)}>
                {t('table.categories')}
              </th>
              {sortable('usage', t('table.usage'), 'hidden @lg:table-cell')}
              <th scope="col" className={head}>
                <span className="sr-only">{t('table.actions')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr>
                <td colSpan={6} className={cn(cell, 'py-8 text-center')}>
                  <Text size="sm" variant="muted">
                    {t('table.nothingFound')}
                  </Text>
                </td>
              </tr>
            ) : null}
            {shown.map(attribute => {
              const en = nameOf(attribute, 'en');
              const unit = unitOf(attribute);
              const categories = attribute.categories
                .map(link => categoryTitles[link.categoryId])
                .filter(Boolean);
              const name = nameOf(attribute, 'uk') ?? attribute.key;
              const typeLine = `${t(`types.${attribute.type}`)}${unit ? `, ${t(`units.${unit}`)}` : ''}`;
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
                        {name}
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
                      <span className="text-xs text-muted-foreground @3xl:hidden">
                        {typeLine} · {t(`levels.${attribute.level}`)}
                      </span>
                    </AppLink>
                  </td>
                  <td className={cn(cell, wide)}>
                    <span className="flex flex-col gap-0.5">
                      <span>{typeLine}</span>
                      <span className="text-xs text-muted-foreground">
                        {t(`levels.${attribute.level}`)}
                        {attribute.isFilterable
                          ? ` · ${t('table.filter')}`
                          : ''}
                      </span>
                    </span>
                  </td>
                  <td className={cn(cell, wide)}>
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
                  <td className={cn(cell, wide, 'max-w-64')}>
                    {categories.length > 0 ? categories.join(', ') : '—'}
                  </td>
                  <td
                    className={cn(cell, 'hidden tabular-nums @lg:table-cell')}
                  >
                    {attribute.usageCount}
                  </td>
                  <td className={cn(cell, 'text-right')}>
                    <Button asChild variant="outline">
                      <AppLink
                        href={routes.catalog.attribute(attribute.key)}
                        aria-label={t('table.editAria', { title: name })}
                      >
                        <Icon name="edit" />
                        <span className="sr-only @3xl:not-sr-only">
                          {t('table.edit')}
                        </span>
                      </AppLink>
                    </Button>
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
