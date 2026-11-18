import { ProductCard } from '@/entities/product';
import { FavoriteButton } from '@/features/add-to-favorite';
import { getFavoriteItems } from '@/features/add-to-favorite/server';
import { AddAllToCartButton, AddToCartButton } from '@/features/cart';
import { routes } from '@/shared/config/routes';
import { getDictionary } from '@/shared/i18n/get-dictionary';
import { type Locale } from '@/shared/i18n/routing';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';

const GRID_CLASS =
  'grid grid-cols-2 gap-x-4 gap-y-8 max-[339px]:grid-cols-1 lg:grid-cols-3';

interface WishlistGridProps {
  lang: Locale;
}

/**
 * The signed-in customer's saved SKUs as catalog cards, each with its own "Add to bag", plus
 * "Add all to bag". Reads the session: render inside `<Suspense>`. Un-hearting a card
 * re-renders the route, so it leaves the grid.
 */
export async function WishlistGrid({ lang }: WishlistGridProps) {
  const [items, { common }] = await Promise.all([
    getFavoriteItems(lang),
    getDictionary(['common'], lang),
  ]);
  const t = common.favorites;

  if (items.length === 0) {
    return (
      <EmptyState icon="favorite" title={t.empty} description={t.emptyText}>
        <Button asChild>
          <AppLink href={routes.products()}>{t.emptyCta}</AppLink>
        </Button>
      </EmptyState>
    );
  }

  const lines = items.flatMap(item => (item.cartLine ? [item.cartLine] : []));

  return (
    <div className="flex flex-col gap-6">
      <AddAllToCartButton
        lines={lines}
        label={t.addAllToCart}
        className="sm:self-end"
      />
      <ul className={GRID_CLASS}>
        {items.map(({ card, cartLine }, index) => (
          <li key={card.variant.id} className="flex flex-col gap-3">
            <ProductCard
              product={card}
              lang={lang}
              priority={index < 2}
              sizes="(min-width: 1024px) 25vw, (min-width: 340px) 50vw, 100vw"
              className="flex-1"
              favoriteButton={
                <FavoriteButton variantId={card.variant.id} initialFavorite />
              }
            />
            <AddToCartButton
              line={cartLine}
              label={cartLine ? t.addToCart : t.soldOut}
              size="small"
              variant="outline"
              className="w-full"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
