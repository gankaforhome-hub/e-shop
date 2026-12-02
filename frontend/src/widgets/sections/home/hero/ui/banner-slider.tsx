'use client';

import { useMemo } from 'react';

import Autoplay from 'embla-carousel-autoplay';

import { useTranslations } from 'next-intl';

import { cn } from '@/shared/lib/utils';
import {
  Carousel,
  CarouselContent,
  CarouselCurrent,
  CarouselItem,
} from '@/shared/ui/carousel';
import { type TBannerSlide } from '@/widgets/sections/home/hero/model/types';

import { BannerSlide } from './banner-slide';

interface BannerSliderProps {
  bannerSlides: TBannerSlide[];
  className?: string;
}

export function BannerSlider({ className, bannerSlides }: BannerSliderProps) {
  const t = useTranslations('common.common.aria');
  // One slide: nowhere to go, so no autoplay and no dots
  const hasMultipleSlides = bannerSlides.length > 1;
  // Embla plugins only run in the browser, so reading matchMedia here can't
  // cause a hydration mismatch; autoplay is skipped for reduced-motion users.
  const plugins = useMemo(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return prefersReducedMotion || !hasMultipleSlides
      ? []
      : [Autoplay({ delay: 4000, stopOnInteraction: false })];
  }, [hasMultipleSlides]);

  return (
    <Carousel
      className={cn('relative z-10 h-full w-full', className)}
      plugins={plugins}
      isFade
      opts={{
        startIndex: 0,
        align: 'start',
        loop: true,
        containScroll: 'trimSnaps',
        duration: 50,
      }}
    >
      <CarouselContent className="flex h-full w-full shrink-0">
        {bannerSlides.map((slide, index) => {
          const isFirstSlide = index === 0;
          return (
            <CarouselItem
              key={`Slide-${slide.id ?? slide.href}`}
              className="relative h-full min-h-0 w-full shrink-0 basis-full overflow-hidden"
            >
              <BannerSlide
                bannerSlide={slide}
                loading={isFirstSlide ? 'eager' : 'lazy'}
                fetchPriority={isFirstSlide ? 'high' : 'auto'}
                src={slide.media.src}
                objectPosition={slide.media.objectPosition}
                zoom={slide.media.zoom}
                alt={slide.media.alt ?? slide.title}
                poster={slide.media.poster ?? ''}
                index={index}
              />
            </CarouselItem>
          );
        })}
      </CarouselContent>
      {/* gap-3: 12px dots 24px apart meet the WCAG 2.5.8 target spacing */}
      {hasMultipleSlides && (
        <div className="absolute bottom-12 left-1/2 z-30 flex -translate-x-1/2 items-center justify-center gap-3">
          {bannerSlides.map((_, idx) => (
            <CarouselCurrent
              key={idx}
              to={idx}
              aria-label={t('goToSlide', { index: idx + 1 })}
            />
          ))}
        </div>
      )}
    </Carousel>
  );
}
