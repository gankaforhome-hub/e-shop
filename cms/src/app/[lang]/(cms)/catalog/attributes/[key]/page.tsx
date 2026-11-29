import { type Metadata } from 'next';

import { notFound } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { getCategoryTitle } from '@/entities/category';
import { getAdminCategories } from '@/entities/category/server';
import { type Attribute } from '@/entities/product';
import { getAttribute } from '@/entities/product/server';
import {
  AttributeForm,
  DeleteAttributeButton,
  ValuesList,
} from '@/features/attribute-editor';
import { routes } from '@/shared/config';
import { getPageTitle } from '@/shared/i18n/get-section-metadata';
import { AppLink } from '@/shared/ui/app-link';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { Heading } from '@/shared/ui/heading';
import { Icon } from '@/shared/ui/icon';
import { PageHeader } from '@/shared/ui/page-header';
import { Text } from '@/shared/ui/text';

interface EditAttributePageProps {
  params: Promise<{ key: string }>;
}

// Reads the session and fresh API data: blocks like the shell instead of streaming
export const instant = false;

const nameOf = (attribute: Attribute) =>
  attribute.names.find(name => name.languageCode === 'uk')?.text ??
  attribute.key;

export async function generateMetadata({
  params,
}: EditAttributePageProps): Promise<Metadata> {
  const { key } = await params;
  const [result, t] = await Promise.all([
    getAttribute(key),
    getTranslations('attributes'),
  ]);
  return {
    title: await getPageTitle(
      result.ok
        ? t('editPageTitle', { title: nameOf(result.data) })
        : t('editTitle'),
    ),
  };
}

export default async function EditAttributePage({
  params,
}: EditAttributePageProps) {
  const { key } = await params;
  const [result, categories, t] = await Promise.all([
    getAttribute(key),
    getAdminCategories(),
    getTranslations(),
  ]);

  if (!result.ok && result.status === 404) {
    notFound();
  }

  const layout =
    'flex animate-in flex-col gap-6 duration-(--dur-normal) ease-subtle fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none';
  const backLink = (
    <AppLink
      href={routes.catalog.attributes}
      className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground-emphasis"
    >
      <Icon name="arrow-left" />
      {t('attributes.back')}
    </AppLink>
  );

  if (!result.ok) {
    if (result.status !== 401 && result.status !== 403) {
      throw new Error(
        `GET /admin/attributes/:key failed with ${result.status}`,
      );
    }
    return (
      <div className={layout}>
        {backLink}
        <EmptyState
          icon="attributes"
          title={t('attributes.forbidden.title')}
          description={t('attributes.forbidden.description')}
        />
      </div>
    );
  }

  const attribute = result.data;
  const isList = attribute.type === 'ENUM' || attribute.type === 'MULTI_ENUM';
  const linked = categories.ok
    ? categories.data.filter(category =>
        attribute.categories.some(link => link.categoryId === category.id),
      )
    : [];

  return (
    <div className={layout}>
      {backLink}
      <PageHeader
        eyebrow={t('attributes.editEyebrow')}
        title={nameOf(attribute)}
        description={t('attributes.editDescription', { key: attribute.key })}
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* Remounts with fresh defaults when another attribute opens */}
          <AttributeForm key={attribute.key} attribute={attribute} />
          {isList ? <ValuesList attribute={attribute} /> : null}
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <Heading headingLevel="h2" variant="card">
              {t('attributes.categories.title')}
            </Heading>
            <Text size="sm" variant="muted">
              {t('attributes.categories.hint')}
            </Text>
            {linked.length > 0 ? (
              <ul className="flex flex-col gap-1.5">
                {linked.map(category => (
                  <li key={category.id}>
                    <AppLink
                      href={routes.catalog.category(category.id)}
                      className="text-sm text-brand underline-offset-4 hover:underline"
                    >
                      {getCategoryTitle(category)}
                    </AppLink>
                  </li>
                ))}
              </ul>
            ) : (
              <Text size="sm">{t('attributes.categories.none')}</Text>
            )}
          </Card>
          <DeleteAttributeButton
            attributeKey={attribute.key}
            title={nameOf(attribute)}
            usageCount={attribute.usageCount}
          />
        </div>
      </div>
    </div>
  );
}
