import { type Media } from '@/entities/media';
import { getMediaThumbnail } from '@/entities/product';
import { cn } from '@/shared/lib/utils';
import { Icon } from '@/shared/ui/icon';

interface MediaThumbProps {
  media: Media | null;
  /** Square side in px */
  size?: 40 | 48 | 64;
  className?: string;
}

const SIZE_CLASS = { 40: 'size-10', 48: 'size-12', 64: 'size-16' } as const;

/** A square preview of an image (or a placeholder icon). */
export function MediaThumb({ media, size = 48, className }: MediaThumbProps) {
  const thumbnail = getMediaThumbnail(media);
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted',
        SIZE_CLASS[size],
        className,
      )}
    >
      {thumbnail ? (
        // Storage files are served as they are: the CMS has no image optimizer
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnail.publicUrl}
          alt=""
          loading="lazy"
          draggable={false}
          width={size}
          height={size}
          style={{ objectPosition: media?.objectPosition }}
          className="size-full object-cover"
        />
      ) : (
        <Icon name="products" className="size-5 text-muted-foreground" />
      )}
    </span>
  );
}
