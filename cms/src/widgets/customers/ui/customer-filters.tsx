import { getTranslations } from 'next-intl/server';

import { type CustomerListQuery } from '@/entities/customer';
import { routes } from '@/shared/config';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select } from '@/shared/ui/select';

interface CustomerFiltersProps {
  query: CustomerListQuery;
}

const toOption = (value: boolean | undefined) =>
  value === undefined ? '' : String(value);

/**
 * Search and filters as a plain GET form: the URL is the state, no client code, and every
 * submit starts again at page 1.
 */
export async function CustomerFilters({ query }: CustomerFiltersProps) {
  const t = await getTranslations('customers');

  const filter = (
    name: 'verified' | 'marketing' | 'google',
    value: boolean | undefined,
    yes: string,
    no: string,
  ) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`customers-${name}`}>{t(`filters.${name}`)}</Label>
      <Select
        id={`customers-${name}`}
        name={name}
        defaultValue={toOption(value)}
      >
        <option value="">{t('filters.any')}</option>
        <option value="true">{yes}</option>
        <option value="false">{no}</option>
      </Select>
    </div>
  );

  return (
    <form
      method="get"
      role="search"
      className="grid gap-4 rounded-xl border border-border bg-card p-4 shadow-card md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto] md:items-end"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="customers-search">{t('search.label')}</Label>
        <Input
          id="customers-search"
          type="search"
          name="search"
          maxLength={100}
          placeholder={t('search.placeholder')}
          defaultValue={query.search ?? ''}
        />
      </div>
      {filter(
        'verified',
        query.verified,
        t('filters.verifiedYes'),
        t('filters.verifiedNo'),
      )}
      {filter('marketing', query.marketing, t('filters.yes'), t('filters.no'))}
      {filter('google', query.google, t('filters.yes'), t('filters.no'))}
      <div className="flex gap-2">
        <Button type="submit">{t('search.submit')}</Button>
        <Button asChild variant="ghost">
          <AppLink href={routes.marketing.customers}>
            {t('search.reset')}
          </AppLink>
        </Button>
      </div>
    </form>
  );
}
