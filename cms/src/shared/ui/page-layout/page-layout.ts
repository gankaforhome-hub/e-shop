import { cva } from 'class-variance-authority';

/**
 * The root of a CMS page: a column that fades in (`motion-reduce` off). `list` spaces list and
 * overview pages, `editor` the editor and detail pages (tighter, under a back link).
 */
export const pageLayout = cva(
  'flex animate-in flex-col duration-(--dur-normal) ease-subtle fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none',
  {
    variants: {
      spacing: { list: 'gap-8', editor: 'gap-6' },
    },
    defaultVariants: { spacing: 'list' },
  },
);
