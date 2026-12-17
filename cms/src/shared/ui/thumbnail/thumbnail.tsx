import { type ReactNode } from 'react';

import { cn } from '@/shared/lib/utils';
import { Icon, type IconName } from '@/shared/ui/icon';

interface ThumbnailProps {
  /** Image URL; none: the muted frame with `fallback` */
  src?: string;
  /** The saved focal point (`media.objectPosition`), so the crop matches the storefront */
  objectPosition?: string;
  /** Icon shown in an empty frame */
  fallback?: IconName;
  /** Frame size and layout; default a 48 px square */
  className?: string;
  /** Overlays on the image (position badge…); the frame is `relative` */
  children?: ReactNode;
}

/**
 * A small list preview of a storage image: a muted rounded frame, the image covering it (lazy, not
 * draggable, so drag-and-drop rows grab the row, not the picture), or a fallback icon.
 */
export function Thumbnail({
  src,
  objectPosition,
  fallback,
  className = 'size-12',
  children,
}: ThumbnailProps) {
  return (
    <span
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted',
        className,
      )}
    >
      {src ? (
        // Storage files are served as they are: the CMS has no image optimizer
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          draggable={false}
          style={objectPosition ? { objectPosition } : undefined}
          className="size-full object-cover"
        />
      ) : fallback ? (
        <Icon name={fallback} className="size-5 text-muted-foreground" />
      ) : null}
      {children}
    </span>
  );
}
