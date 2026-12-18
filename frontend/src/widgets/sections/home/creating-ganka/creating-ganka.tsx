import { type NewCollectionBlockDTO } from '@/entities/collection';
import { routes } from '@/shared/config/routes';
import { type Locale } from '@/shared/i18n/routing';
import { cn } from '@/shared/lib/utils';
import { AppLink } from '@/shared/ui/app-link';
import { Button } from '@/shared/ui/button';
import { Container } from '@/shared/ui/container';
import { Heading } from '@/shared/ui/heading';
import { ImageGridItem } from '@/shared/ui/image-grid-item';
import { Section } from '@/shared/ui/section';
import { Text } from '@/shared/ui/text';

interface ICreatingGankaSection {
  title: string;
  subtitle: string;
  teaser: string;
  collection: string;
  slug: string;
  releaseDate: string;
  /** "Release date" before a date set in the CMS */
  releaseDateLabel: string;
  images: {
    left: { src: string; alt: string };
    right: { src: string; alt: string };
  };
  btnSeeMore: string;
  /** Hidden continuation of the CTA for screen readers and SEO ("…about the new collection"). */
  btnSeeMoreContext: string;
  /** The block set in the CMS; `null`: the static texts and photos above */
  block: NewCollectionBlockDTO | null;
  lang: Locale;
  className?: string;
}

// A calendar day as uk "01.01.2027" / en "01/01/2027"; UTC, so the day never shifts
const formatReleaseDate = (day: string, lang: Locale) =>
  new Intl.DateTimeFormat(lang === 'uk' ? 'uk-UA' : 'en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`));

export function CreatingGankaSection({
  title = '',
  subtitle = '',
  teaser = '',
  collection = '',
  slug = '',
  releaseDate = '',
  releaseDateLabel,
  images,
  btnSeeMore = '',
  btnSeeMoreContext,
  block,
  lang,
  className,
}: ICreatingGankaSection) {
  const shown = block
    ? {
        subtitle: block.subtitle,
        teaser: block.teaser,
        collection: block.collectionTitle,
        releaseDate: block.releaseDate
          ? `${releaseDateLabel}: ${formatReleaseDate(block.releaseDate, lang)}`
          : null,
        href: routes.collection(block.collectionSlug),
        left: block.leftImage,
        right: block.rightImage,
      }
    : {
        subtitle,
        teaser,
        collection,
        releaseDate,
        href: slug ? routes.collection(slug) : routes.collections,
        left: { src: images.left.src || '', alt: images.left.alt || '' },
        right: { src: images.right.src || '', alt: images.right.alt || '' },
      };

  return (
    <>
      <Section className={cn(className)} aria-labelledby="creating-ganka">
        <Container>
          <Heading
            id="creating-ganka"
            headingLevel="h2"
            variant="section"
            position="center"
            visibility="hidden"
            className="mx-auto mb-8 md:mb-6 xl:mb-16"
          >
            {title}
          </Heading>

          <div
            className={cn(
              'grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 md:gap-1 xl:grid-cols-3',
            )}
          >
            <ImageGridItem
              image={shown.left}
              aspect="aspect-square"
              items={3}
              className="h-full w-full"
            />

            <div
              className={cn(
                'bg-muted flex h-full min-h-80 w-full flex-col items-center justify-center p-6 text-center md:aspect-auto md:p-10',
              )}
            >
              <div className="flex max-w-[90%] flex-col items-center justify-center gap-4">
                <Text className="leading-snug">{shown.subtitle}</Text>

                <Text className="text-sm leading-snug sm:text-base">
                  {shown.teaser ? `${shown.teaser}: ` : null}
                  <span className="text-accent-foreground font-medium">
                    {shown.collection}
                  </span>
                </Text>
                {shown.releaseDate ? (
                  <Text className="text-sm leading-snug sm:text-base">
                    {shown.releaseDate}
                  </Text>
                ) : null}
              </div>

              <Button asChild className="max-md:min-w-50 mt-10">
                <AppLink href={shown.href}>
                  {btnSeeMore}
                  <span className="sr-only"> {btnSeeMoreContext}</span>
                </AppLink>
              </Button>
            </div>

            <ImageGridItem
              image={shown.right}
              aspect="aspect-square md:aspect-auto"
              items={3}
              className="h-full w-full md:hidden xl:block"
            />
          </div>
        </Container>
      </Section>
    </>
  );
}
