'use client';

import { useId, useState, useTransition } from 'react';

import { useTranslations } from 'next-intl';

import { type Attribute } from '@/entities/product';
import { routes } from '@/shared/config';
import { useRouter } from '@/shared/i18n/navigation';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Heading } from '@/shared/ui/heading';
import { Icon } from '@/shared/ui/icon';
import { Select } from '@/shared/ui/select';
import { Text } from '@/shared/ui/text';

import { setCategoryAttributesAction } from '../api/attribute-actions';
import { type AttributeErrorKey } from '../model/attribute.schema';

interface CategoryAttributesEditorProps {
  categoryId: string;
  /** The whole dictionary (`GET /admin/attributes`). */
  attributes: Attribute[];
}

const nameOf = (attribute: Attribute) =>
  attribute.names.find(name => name.languageCode === 'uk')?.text ??
  attribute.key;

/** Keys the category has, in its order. */
const categoryKeys = (attributes: Attribute[], categoryId: string) =>
  attributes
    .flatMap(attribute => {
      const link = attribute.categories.find(c => c.categoryId === categoryId);
      return link ? [{ key: attribute.key, order: link.sortOrder }] : [];
    })
    .toSorted((a, b) => a.order - b.order)
    .map(item => item.key);

/**
 * The attributes of a category: the fields of its product form and, for filterable ones, the
 * catalog filter groups in this order. A draft, saved by one request; the API refuses to take away
 * an attribute that products of the category store.
 */
export function CategoryAttributesEditor({
  categoryId,
  attributes,
}: CategoryAttributesEditorProps) {
  const t = useTranslations('attributes.category');
  const tAll = useTranslations('attributes');
  const router = useRouter();
  const id = useId();
  const stored = categoryKeys(attributes, categoryId);
  const [keys, setKeys] = useState(stored);
  // A refresh brings the saved list: start from it again
  const [shownProps, setShownProps] = useState(attributes);
  if (attributes !== shownProps) {
    setShownProps(attributes);
    setKeys(stored);
  }
  const [toAdd, setToAdd] = useState('');
  const [error, setError] = useState<AttributeErrorKey | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const byKey = new Map(
    attributes.map(attribute => [attribute.key, attribute]),
  );
  const available = attributes.filter(
    attribute => !keys.includes(attribute.key),
  );
  const isDirty = keys.join() !== stored.join();

  const change = (next: string[]) => {
    setKeys(next);
    setSaved(false);
    setError(null);
  };
  const move = (index: number, by: -1 | 1) => {
    const next = [...keys];
    const [item] = next.splice(index, 1);
    if (item) {
      next.splice(index + by, 0, item);
      change(next);
    }
  };
  const add = () => {
    if (toAdd) {
      change([...keys, toAdd]);
      setToAdd('');
    }
  };

  const save = () =>
    startTransition(async () => {
      setError(null);
      const result = await setCategoryAttributesAction(categoryId, keys);
      if (result.ok) {
        setSaved(true);
        router.refresh();
      } else {
        setError(result.error);
      }
    });

  return (
    <Card>
      <div className="flex flex-col gap-1">
        <Heading headingLevel="h2" variant="card">
          {t('title')}
        </Heading>
        <Text size="sm" variant="muted">
          {t('hint')}
        </Text>
      </div>
      {keys.length === 0 ? (
        <Text size="sm" variant="muted">
          {t('empty')}
        </Text>
      ) : (
        <ol className="flex flex-col rounded-xl border border-border">
          {keys.map((key, index) => {
            const attribute = byKey.get(key);
            const title = attribute ? nameOf(attribute) : key;
            return (
              <li
                key={key}
                className="flex items-center gap-3 border-b border-border px-3 py-2 last:border-b-0"
              >
                <span className="w-6 shrink-0 text-right text-sm text-muted-foreground tabular-nums">
                  {index + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <AppLink
                    href={routes.catalog.attribute(key)}
                    className="truncate font-medium text-foreground-emphasis hover:underline"
                  >
                    {title}
                  </AppLink>
                  <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span className="font-mono">{key}</span>
                    {attribute ? (
                      <span>
                        {tAll(`levels.${attribute.level}`)}
                        {attribute.isFilterable ? ` · ${t('filter')}` : ''}
                      </span>
                    ) : null}
                  </span>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t('up', { title })}
                    disabled={index === 0 || isPending}
                    onClick={() => move(index, -1)}
                  >
                    <Icon name="arrow-up" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t('down', { title })}
                    disabled={index === keys.length - 1 || isPending}
                    onClick={() => move(index, 1)}
                  >
                    <Icon name="arrow-down" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghostDestructive"
                    size="icon"
                    aria-label={t('remove', { title })}
                    disabled={isPending}
                    onClick={() => change(keys.filter(item => item !== key))}
                  >
                    <Icon name="delete" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {available.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={`${id}-add`} className="sr-only">
            {t('addLabel')}
          </label>
          <Select
            id={`${id}-add`}
            value={toAdd}
            onChange={event => setToAdd(event.target.value)}
            className="w-auto min-w-56"
          >
            <option value="">{t('addPlaceholder')}</option>
            {available.map(attribute => (
              <option key={attribute.key} value={attribute.key}>
                {nameOf(attribute)} ({attribute.key})
              </option>
            ))}
          </Select>
          <Button
            type="button"
            variant="ghost"
            disabled={!toAdd || isPending}
            onClick={add}
          >
            <Icon name="add" />
            {t('add')}
          </Button>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
        {error ? (
          <Text role="alert" size="sm" variant="destructive">
            {tAll(`errors.${error}`)}
          </Text>
        ) : null}
        {saved && !isDirty ? (
          <Text role="status" size="sm" variant="muted">
            {t('saved')}
          </Text>
        ) : null}
        {isDirty ? (
          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={() => change(stored)}
          >
            {t('reset')}
          </Button>
        ) : null}
        <Button type="button" disabled={!isDirty || isPending} onClick={save}>
          {isPending ? t('saving') : t('save')}
        </Button>
      </div>
    </Card>
  );
}
