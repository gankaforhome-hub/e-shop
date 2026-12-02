import { Suspense } from 'react';

import { notFound } from 'next/navigation';

import { getLocalizedProducts, getProductBySlug } from '@/entities/product';
import { routes } from '@/shared/config/routes';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { isValidLocale } from '@/shared/i18n/helpers';
import { defaultLocale, locales } from '@/shared/i18n/routing';
import { Breadcrumbs } from '@/shared/ui/breadcrumbs';
import {
  ProductDetailSection,
  ProductDetailSkeleton,
  ProductRecommendations,
} from '@/widgets/sections/product';

interface ProductPageProps {
  params: Promise<{ productSlug: string; lang: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const EMPTY_CATALOG_SLUG = 'empty-catalog';

export async function generateStaticParams() {
  const perLocale = await Promise.all(
    locales.map(async lang =>
      (await getLocalizedProducts(lang)).map(product => ({
        lang,
        productSlug: product.slug,
      })),
    ),
  );
  const allParams = perLocale.flat();
  // Cache Components refuse an empty list (build error); with an empty catalog
  // one placeholder keeps the build going and prerenders the 404 page
  return allParams.length > 0
    ? allParams
    : [{ lang: defaultLocale, productSlug: EMPTY_CATALOG_SLUG }];
}

export default async function ProductPage({
  params,
  searchParams,
}: ProductPageProps) {
  const { productSlug, lang } = await params;

  if (!isValidLocale(lang)) {
    notFound();
  }

  const [dict, product] = await Promise.all([
    getDictionary(['common'], lang),
    getProductBySlug(productSlug, lang),
  ]);
  if (!product) {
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
          {
            label: product.primaryCollection.title,
            href: routes.collection(product.primaryCollection.slug),
          },
        ]}
      />
      {/* The selected variant comes from `?variant=`, so only this part streams */}
      <Suspense fallback={<ProductDetailSkeleton />}>
        <ProductDetailSection
          product={product}
          lang={lang}
          searchParams={searchParams}
        />
      </Suspense>
      {/* Cached headings + grids; only the favorites hearts stream (own Suspense) */}
      <ProductRecommendations productId={product.id} lang={lang} />
    </>
  );
}
