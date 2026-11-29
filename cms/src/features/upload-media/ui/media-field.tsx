'use client';

import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';

import { useTranslations } from 'next-intl';

import { type Media } from '@/entities/media';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Text } from '@/shared/ui/text';

import {
  updateMediaAction,
  uploadMediaAction,
  type MediaActionResult,
  type UpdateMediaActionInput,
} from '../api/media-actions';
import { compressImage } from '../lib/compress-image';
import {
  MAX_UPLOAD_BYTES,
  MEDIA_ALT_MAX_LENGTH,
  type MediaErrorKey,
} from '../model/media-error';

/** Shapes the storefront crops the image to (card cover, home hero). */
export type MediaFieldAspect = '570/585' | '16/9';

interface MediaFieldProps {
  label: string;
  /** The uploaded image, or `null` when none is chosen. The form keeps `value.id`. */
  value: Media | null;
  onChange: (media: Media | null) => void;
  aspect: MediaFieldAspect;
  disabled?: boolean;
}

// Tallest focal picker, so a portrait photo doesn't push the form off the screen
const FOCAL_PICKER_MAX_HEIGHT_REM = 18;

const clampFraction = (fraction: number) =>
  Math.round(Math.min(1, Math.max(0, fraction)) * 100) / 100;

type FocalPoint = { x: number; y: number };

const KEY_DELTAS: Partial<Record<string, FocalPoint>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/**
 * The window `object-fit: cover` cuts from the photo, in fractions of it.
 * With `object-position: X% Y%` its left edge sits at `X * (1 - width)`,
 * so the frame drawn from the focal point matches the storefront crop exactly.
 */
const getCropFrame = (media: Media, aspect: MediaFieldAspect) => {
  const [aspectWidth = 1, aspectHeight = 1] = aspect.split('/').map(Number);
  const ratio = media.width / media.height / (aspectWidth / aspectHeight);
  const width = ratio > 1 ? 1 / ratio : 1;
  const height = ratio < 1 ? ratio : 1;
  return { width, height, fits: width > 0.995 && height > 0.995 };
};

export function MediaField({
  label,
  value,
  onChange,
  aspect,
  disabled = false,
}: MediaFieldProps) {
  const t = useTranslations('media');
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'uploading' | 'saving' | null>(null);
  const [error, setError] = useState<MediaErrorKey | null>(null);
  // Frame position while it is dragged or moved by keys, before it is saved
  const [draft, setDraft] = useState<FocalPoint | null>(null);
  const dragGrab = useRef<FocalPoint | null>(null);

  const isLocked = disabled || busy !== null;

  const finish = (result: MediaActionResult) => {
    if (result.ok) {
      onChange(result.media);
    } else {
      setError(result.error);
    }
  };

  const upload = async (file: File) => {
    setError(null);
    setBusy('uploading');
    try {
      const prepared = await compressImage(file);
      if (prepared.size > MAX_UPLOAD_BYTES) {
        setError('tooLarge');
        return;
      }

      const formData = new FormData();
      formData.append('file', prepared);
      // A replacement keeps the text of the image it replaces
      if (value?.alt) {
        formData.append('alt', value.alt);
      }
      finish(await uploadMediaAction(formData));
    } catch {
      setError('serverError');
    } finally {
      setBusy(null);
    }
  };

  const save = async (changes: Omit<UpdateMediaActionInput, 'id'>) => {
    if (!value) {
      return;
    }
    setError(null);
    setBusy('saving');
    try {
      finish(await updateMediaAction({ id: value.id, ...changes }));
    } catch {
      setError('serverError');
    } finally {
      setBusy(null);
    }
  };

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Lets the same file be chosen again after an error
    event.target.value = '';
    if (file) {
      void upload(file);
    }
  };

  const frame = value ? getCropFrame(value, aspect) : null;
  const focal = draft ?? (value ? { x: value.focalX, y: value.focalY } : null);

  const commitDraft = (next: FocalPoint | null) => {
    if (next && value && (next.x !== value.focalX || next.y !== value.focalY)) {
      void save({ focalX: next.x, focalY: next.y }).finally(() =>
        setDraft(null),
      );
    } else {
      setDraft(null);
    }
  };

  // Places the frame so the grabbed point stays under the pointer
  const focalFromPointer = (
    event: PointerEvent<HTMLDivElement>,
    grab: FocalPoint,
  ): FocalPoint | null => {
    if (!frame) {
      return null;
    }
    const { left, top, width, height } =
      event.currentTarget.getBoundingClientRect();
    const toFocal = (pointer: number, offset: number, size: number) =>
      size < 1
        ? clampFraction((pointer - offset - size / 2) / (1 - size))
        : 0.5;
    return {
      x: toFocal((event.clientX - left) / width, grab.x, frame.width),
      y: toFocal((event.clientY - top) / height, grab.y, frame.height),
    };
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (isLocked || !frame || !focal || event.button !== 0) {
      return;
    }
    const { left, top, width, height } =
      event.currentTarget.getBoundingClientRect();
    const pointerX = (event.clientX - left) / width;
    const pointerY = (event.clientY - top) / height;
    const frameLeft = focal.x * (1 - frame.width);
    const frameTop = focal.y * (1 - frame.height);
    const inside =
      pointerX >= frameLeft &&
      pointerX <= frameLeft + frame.width &&
      pointerY >= frameTop &&
      pointerY <= frameTop + frame.height;
    // Grabbing the frame keeps its offset; a click outside centres it there
    const grab = inside
      ? {
          x: pointerX - (frameLeft + frame.width / 2),
          y: pointerY - (frameTop + frame.height / 2),
        }
      : { x: 0, y: 0 };
    dragGrab.current = grab;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraft(focalFromPointer(event, grab));
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragGrab.current) {
      setDraft(focalFromPointer(event, dragGrab.current));
    }
  };

  const endDrag = () => {
    if (dragGrab.current) {
      dragGrab.current = null;
      commitDraft(draft);
    }
  };

  const moveByKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.1 : 0.02;
    const delta = KEY_DELTAS[event.key];
    if (isLocked || !focal || !delta) {
      return;
    }
    event.preventDefault();
    setDraft({
      x: clampFraction(focal.x + delta.x * step),
      y: clampFraction(focal.y + delta.y * step),
    });
  };

  const largest = value?.variants.at(-1);
  const objectPosition = draft
    ? `${draft.x * 100}% ${draft.y * 100}%`
    : value?.objectPosition;
  const srcSet = value?.variants
    .map(variant => `${variant.publicUrl} ${variant.width}w`)
    .join(', ');

  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      className="flex flex-col gap-3"
    >
      <Text as="span" id={`${id}-label`} size="sm" weight="medium">
        {label}
      </Text>

      <div
        role="img"
        aria-label={t('field.previewLabel')}
        style={{ aspectRatio: aspect.replace('/', ' / ') }}
        className="relative w-full max-w-sm overflow-hidden rounded-md border border-border bg-muted"
      >
        {value && largest ? (
          // Storage files are served as they are: the CMS has no image optimizer
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={largest.publicUrl}
            srcSet={srcSet}
            sizes="24rem"
            alt={value.alt ?? ''}
            style={{ objectPosition }}
            className="size-full object-cover"
          />
        ) : (
          <Text
            size="sm"
            variant="muted"
            className="absolute inset-0 flex items-center justify-center"
          >
            {t('field.empty')}
          </Text>
        )}
      </div>
      <Text size="xs" variant="muted">
        {t('field.aspectHint', { ratio: aspect.replace('/', ':') })}
      </Text>

      <input
        ref={fileInput}
        type="file"
        // Any image: an SVG or GIF reaches the API, which answers with a clear error
        accept="image/*"
        tabIndex={-1}
        className="sr-only"
        aria-hidden="true"
        onChange={handleFile}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={isLocked} onClick={() => fileInput.current?.click()}>
          {value ? t('field.replace') : t('field.upload')}
        </Button>
        {value ? (
          <Button
            variant="ghost"
            disabled={isLocked}
            onClick={() => onChange(null)}
          >
            {t('field.remove')}
          </Button>
        ) : null}
        {busy ? (
          <Text role="status" size="xs" variant="muted">
            {t(busy === 'uploading' ? 'field.uploading' : 'field.saving')}
          </Text>
        ) : null}
      </div>
      {error ? (
        <Text role="alert" size="sm" variant="destructive">
          {t(`errors.${error}`)}
        </Text>
      ) : null}

      {value && largest && frame && focal ? (
        <>
          <div className="flex flex-col gap-1.5">
            <Text as="span" id={`${id}-focal`} size="sm" weight="medium">
              {t('field.focalPoint')}
            </Text>
            <div
              role="application"
              tabIndex={isLocked || frame.fits ? -1 : 0}
              aria-labelledby={`${id}-focal`}
              aria-describedby={`${id}-focal-hint`}
              aria-disabled={isLocked || undefined}
              onPointerDown={frame.fits ? undefined : startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={frame.fits ? undefined : moveByKey}
              onKeyUp={() => {
                if (draft && !dragGrab.current) {
                  commitDraft(draft);
                }
              }}
              style={{
                aspectRatio: `${value.width} / ${value.height}`,
                maxWidth: `${(FOCAL_PICKER_MAX_HEIGHT_REM * value.width) / value.height}rem`,
              }}
              className="relative w-full touch-none overflow-hidden rounded-md border border-border outline-none select-none focus-visible:ring-2 focus-visible:ring-ring aria-disabled:opacity-70"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={largest.publicUrl}
                alt=""
                draggable={false}
                className="pointer-events-none size-full"
              />
              {/* The part of the photo the storefront shows; the rest is dimmed */}
              <span
                aria-hidden="true"
                style={{
                  width: `${frame.width * 100}%`,
                  height: `${frame.height * 100}%`,
                  left: `${focal.x * (1 - frame.width) * 100}%`,
                  top: `${focal.y * (1 - frame.height) * 100}%`,
                }}
                className={cn(
                  'pointer-events-none absolute border-2 border-card shadow-[0_0_0_100vmax_color-mix(in_oklab,var(--color-scrim)_55%,transparent)]',
                  !frame.fits && 'cursor-move',
                )}
              >
                {/* Rule-of-thirds guides */}
                <span className="absolute inset-y-0 left-1/3 w-px bg-card/60" />
                <span className="absolute inset-y-0 left-2/3 w-px bg-card/60" />
                <span className="absolute inset-x-0 top-1/3 h-px bg-card/60" />
                <span className="absolute inset-x-0 top-2/3 h-px bg-card/60" />
              </span>
            </div>
            <Text id={`${id}-focal-hint`} size="xs" variant="muted">
              {t(frame.fits ? 'field.focalFits' : 'field.focalHint')}
            </Text>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-alt`}>{t('field.alt')}</Label>
            <Input
              id={`${id}-alt`}
              // Remounts with the saved text after the API answers
              key={`${value.id}:${value.alt ?? ''}`}
              defaultValue={value.alt ?? ''}
              maxLength={MEDIA_ALT_MAX_LENGTH}
              disabled={isLocked}
              aria-describedby={`${id}-alt-hint`}
              onBlur={event => {
                const next = event.target.value.trim();
                if (next !== (value.alt ?? '')) {
                  void save({ alt: next || null });
                }
              }}
            />
            <Text id={`${id}-alt-hint`} size="xs" variant="muted">
              {t('field.altHint')}
            </Text>
          </div>
        </>
      ) : null}
    </div>
  );
}
