'use client';

import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';

import { useTranslations } from 'next-intl';

import { type Media } from '@/entities/media';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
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
  MEDIA_ZOOM_MAX,
  MEDIA_ZOOM_MIN,
  type MediaErrorKey,
} from '../model/media-error';

/** Shapes the storefront crops the image to (card cover, home hero). */
export type MediaFieldAspect = '1/1' | '570/585' | '16/9';

interface MediaFieldProps {
  label: string;
  /** The uploaded image, or `null` when none is chosen. The form keeps `value.id`. */
  value: Media | null;
  onChange: (media: Media | null) => void;
  aspect: MediaFieldAspect;
  disabled?: boolean;
  /**
   * `add`: a compact "add a photo" tile (click or drop a file) for lists such as a gallery;
   * the uploaded image goes to `onChange` and the tile stays empty for the next one.
   */
  variant?: 'default' | 'add';
  /** `add` only: several files at once (picked or dropped), up to `maxFiles` */
  multiple?: boolean;
  maxFiles?: number;
  /** `add` only: every image of one pick, in the picked order, once all are uploaded */
  onAdd?: (media: Media[]) => void;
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
 * The window `object-fit: cover` cuts from the photo, in fractions of it, then `zoom` shrinks it.
 * With `object-position: X% Y%` its left edge sits at `X * (1 - width)`; the storefront zooms with
 * `scale(zoom)` around the same `X% Y%`, which keeps that formula exact for the smaller window.
 */
const getCropFrame = (media: Media, aspect: MediaFieldAspect, zoom = 1) => {
  const [aspectWidth = 1, aspectHeight = 1] = aspect.split('/').map(Number);
  const ratio = media.width / media.height / (aspectWidth / aspectHeight);
  const width = (ratio > 1 ? 1 / ratio : 1) / zoom;
  const height = (ratio < 1 ? ratio : 1) / zoom;
  return { width, height, fits: width > 0.995 && height > 0.995 };
};

// Fewest source pixels across a zoomed frame, so the shown part stays sharp (2x screens):
// wide banners fill the screen, cards and covers are at most ~700 px wide
const MIN_CROP_WIDTH_PX: Record<MediaFieldAspect, number> = {
  '1/1': 1000,
  '570/585': 1000,
  '16/9': 1600,
};
const ZOOM_STEP = 0.1;

const roundZoom = (zoom: number) => Math.round(zoom * 100) / 100;

/** The most a photo can be zoomed before the shown part gets blurry (at least 1). */
const getMaxZoom = (media: Media, aspect: MediaFieldAspect) => {
  const cropWidthPx = getCropFrame(media, aspect).width * media.width;
  return roundZoom(
    Math.min(
      MEDIA_ZOOM_MAX,
      Math.max(MEDIA_ZOOM_MIN, cropWidthPx / MIN_CROP_WIDTH_PX[aspect]),
    ),
  );
};

export function MediaField({
  label,
  value,
  onChange,
  aspect,
  disabled = false,
  variant = 'default',
  multiple = false,
  maxFiles = 1,
  onAdd,
}: MediaFieldProps) {
  const t = useTranslations('media');
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<'uploading' | 'saving' | null>(null);
  // Several files: how many are uploaded so far
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [error, setError] = useState<MediaErrorKey | null>(null);
  // Frame position while it is dragged or moved by keys, before it is saved
  const [draft, setDraft] = useState<FocalPoint | null>(null);
  // Zoom while the slider moves, before it is saved
  const [draftZoom, setDraftZoom] = useState<number | null>(null);
  // A file is dragged over the add tile
  const [isDropTarget, setIsDropTarget] = useState(false);
  const dragGrab = useRef<FocalPoint | null>(null);

  const isLocked = disabled || busy !== null;

  const finish = (result: MediaActionResult) => {
    if (result.ok) {
      onChange(result.media);
    } else {
      setError(result.error);
    }
  };

  /** One file; a failure is shown and the next file still goes. */
  const uploadOne = async (file: File): Promise<Media | null> => {
    try {
      const prepared = await compressImage(file);
      if (prepared.size > MAX_UPLOAD_BYTES) {
        setError('tooLarge');
        return null;
      }

      const formData = new FormData();
      formData.append('file', prepared);
      // A replacement keeps the text of the image it replaces
      if (value?.alt) {
        formData.append('alt', value.alt);
      }
      const result = await uploadMediaAction(formData);
      if (result.ok) {
        return result.media;
      }
      setError(result.error);
    } catch {
      setError('serverError');
    }
    return null;
  };

  // One after another: the API rate-limits uploads, and the order stays the picked one
  const upload = async (picked: File[]) => {
    const files = picked.slice(0, multiple ? Math.max(1, maxFiles) : 1);
    if (files.length === 0) {
      return;
    }
    setError(null);
    setBusy('uploading');
    const uploaded: Media[] = [];
    try {
      for (const [index, file] of files.entries()) {
        setProgress(
          files.length > 1 ? { done: index, total: files.length } : null,
        );
        const media = await uploadOne(file);
        if (media) {
          uploaded.push(media);
        }
      }
    } finally {
      setBusy(null);
      setProgress(null);
    }
    if (onAdd) {
      if (uploaded.length > 0) {
        onAdd(uploaded);
      }
    } else if (uploaded[0]) {
      onChange(uploaded[0]);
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
    const files = [...(event.target.files ?? [])];
    // Lets the same file be chosen again after an error
    event.target.value = '';
    void upload(files);
  };

  const dropFile = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setIsDropTarget(false);
    if (!isLocked) {
      void upload([...event.dataTransfer.files]);
    }
  };

  const uploadingText = progress
    ? t('field.uploadingMany', {
        done: progress.done + 1,
        total: progress.total,
      })
    : t('field.uploading');

  const fileField = (
    <input
      ref={fileInput}
      type="file"
      // Any image: an SVG or GIF reaches the API, which answers with a clear error
      accept="image/*"
      multiple={variant === 'add' && multiple}
      tabIndex={-1}
      className="sr-only"
      aria-hidden="true"
      onChange={handleFile}
    />
  );
  if (variant === 'add') {
    return (
      <div className="flex flex-col gap-2">
        {fileField}
        <button
          type="button"
          disabled={isLocked}
          data-drop-target={isDropTarget || undefined}
          aria-describedby={`${id}-add-hint`}
          onClick={() => fileInput.current?.click()}
          onDragOver={event => {
            event.preventDefault();
            setIsDropTarget(true);
          }}
          onDragLeave={() => setIsDropTarget(false)}
          onDrop={dropFile}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-border px-4 py-6 text-center transition-colors duration-(--dur-fast) outline-none hover:border-brand hover:bg-brand-subtle focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-60 data-drop-target:border-brand data-drop-target:bg-brand-subtle"
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-brand-subtle text-brand">
            <Icon name="image-add" className="size-5" />
          </span>
          <Text as="span" size="sm" weight="medium">
            {busy === 'uploading' ? uploadingText : label}
          </Text>
          <Text as="span" id={`${id}-add-hint`} size="xs" variant="muted">
            {t('field.addHint', { ratio: aspect.replace('/', ':') })}
          </Text>
        </button>
        {error ? (
          <Text role="alert" size="sm" variant="destructive">
            {t(`errors.${error}`)}
          </Text>
        ) : null}
      </div>
    );
  }

  const maxZoom = value ? getMaxZoom(value, aspect) : MEDIA_ZOOM_MIN;
  // A zoom saved for a larger file is shown within this photo's limit
  const zoom = Math.min(draftZoom ?? value?.zoom ?? MEDIA_ZOOM_MIN, maxZoom);
  const frame = value ? getCropFrame(value, aspect, zoom) : null;
  const focal = draft ?? (value ? { x: value.focalX, y: value.focalY } : null);

  const commitZoom = (next: number) => {
    const rounded = roundZoom(
      Math.min(maxZoom, Math.max(MEDIA_ZOOM_MIN, next)),
    );
    if (value && rounded !== value.zoom) {
      setDraftZoom(rounded);
      void save({ zoom: rounded }).finally(() => setDraftZoom(null));
    } else {
      setDraftZoom(null);
    }
  };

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
            style={{
              objectPosition,
              // The storefront zooms the same way (AppMedia `zoom`)
              ...(zoom > 1 && {
                transform: `scale(${zoom})`,
                transformOrigin: objectPosition,
              }),
            }}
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

      {fileField}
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
            {busy === 'uploading' ? uploadingText : t('field.saving')}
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
            {maxZoom > MEDIA_ZOOM_MIN ? (
              <>
                <Label htmlFor={`${id}-zoom`}>
                  {t('field.zoom', { zoom: zoom.toFixed(1) })}
                </Label>
                <div className="flex max-w-sm items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t('field.zoomOut')}
                    disabled={isLocked || zoom <= MEDIA_ZOOM_MIN}
                    onClick={() => commitZoom(zoom - ZOOM_STEP)}
                  >
                    <Icon name="zoom-out" />
                  </Button>
                  <input
                    id={`${id}-zoom`}
                    type="range"
                    min={MEDIA_ZOOM_MIN}
                    max={maxZoom}
                    step={0.05}
                    value={zoom}
                    disabled={isLocked}
                    aria-describedby={`${id}-zoom-hint`}
                    aria-valuetext={`${zoom.toFixed(1)}×`}
                    onChange={event => setDraftZoom(Number(event.target.value))}
                    // Saved once the thumb is let go (pointer, keys or focus leaving)
                    onPointerUp={event =>
                      commitZoom(Number(event.currentTarget.value))
                    }
                    onKeyUp={event =>
                      commitZoom(Number(event.currentTarget.value))
                    }
                    onBlur={() => {
                      if (draftZoom !== null) {
                        commitZoom(draftZoom);
                      }
                    }}
                    className="h-2 min-w-0 flex-1 cursor-pointer accent-brand disabled:cursor-default"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t('field.zoomIn')}
                    disabled={isLocked || zoom >= maxZoom}
                    onClick={() => commitZoom(zoom + ZOOM_STEP)}
                  >
                    <Icon name="zoom-in" />
                  </Button>
                </div>
                <Text id={`${id}-zoom-hint`} size="xs" variant="muted">
                  {t('field.zoomHint', { max: maxZoom.toFixed(1) })}
                </Text>
              </>
            ) : (
              <Text id={`${id}-zoom-hint`} size="xs" variant="muted">
                {t('field.zoomUnavailable')}
              </Text>
            )}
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
