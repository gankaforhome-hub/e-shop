import { Suspense } from 'react';

import { notFound } from 'next/navigation';

import { getCollectionBySlug, loadCollections } from '@/entities/collection';
import { routes } from '@/shared/config/routes';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { isValidLocale } from '@/shared/i18n/helpers';
import { defaultLocale, locales } from '@/shared/i18n/routing';
import { Breadcrumbs } from '@/shared/ui/breadcrumbs';
import { Container } from '@/shared/ui/container';
import { EmptyState } from '@/shared/ui/empty-state';
import { Heading } from '@/shared/ui/heading';
import { ImageTextPanel } from '@/shared/ui/image-text-panel';
import { Section } from '@/shared/ui/section';
import { SectionIntro } from '@/shared/ui/section-intro';
import {
  ProductGridLoader,
  ProductGridSkeleton,
} from '@/widgets/sections/products/grid';

interface PageProps {
  params: Promise<{
    lang: string;
    collectionSlug: string;
  }>;
}

const EMPTY_CATALOG_SLUG = 'empty-catalog';

export async function generateStaticParams() {
  // Strict read: a build without the API fails instead of shipping no pages
  const perLocale = await Promise.all(
    locales.map(async lang =>
      (await loadCollections(lang)).map(collection => ({
        lang,
        collectionSlug: collection.slug,
      })),
    ),
  );
  const allParams = perLocale.flat();
  // Cache Components refuse an empty list (build error); with no collections
  // one placeholder keeps the build going and prerenders the 404 page
  return allParams.length > 0
    ? allParams
    : [{ lang: defaultLocale, collectionSlug: EMPTY_CATALOG_SLUG }];
}

export default async function CollectionPage({ params }: PageProps) {
  const { lang, collectionSlug } = await params;

  if (!isValidLocale(lang)) {
    notFound();
  }

  const [dict, collection] = await Promise.all([
    getDictionary(['common', 'collections'], lang),
    getCollectionBySlug(collectionSlug, lang),
  ]);

  if (!collection) {
    notFound();
  }

  return (
    <>
      <Breadcrumbs
        items={[
          {
            label: dict.common.navigation.main.collections,
            href: routes.collections,
          },
        ]}
      />
      <Section>
        <Container>
          <SectionIntro
            className="tracking-wider"
            headingId={collection.title}
            headingLevel="h1"
            heading={collection.title}
            headingFont="display"
            description={collection.shortDescription}
            headingVisible
          />
          <ImageTextPanel
            image={collection.media}
            paragraphs={collection.description}
            imagePosition="left"
            priority
          />
        </Container>
      </Section>

      <Section>
        <Container>
          <Heading headingLevel="h2" visibility={'hidden'}>
            {`${dict.collections.collectionProducts.sectionTitle} ${collection.title}`}
          </Heading>

          <Suspense fallback={<ProductGridSkeleton count={4} />}>
            <ProductGridLoader
              query={{ lang, collectionSlug: collection.slug }}
              limit={12}
              emptyState={
                <EmptyState title={dict.collections.collectionProducts.empty} />
              }
            />
          </Suspense>
        </Container>
      </Section>
    </>
  );
}
