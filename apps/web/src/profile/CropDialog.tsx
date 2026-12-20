import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '@/components/form/ConfirmDialog';

import {
  MAX_ZOOM,
  cropFractions,
  initialCrop,
  panCrop,
  sideOf,
  zoomCrop,
  type Crop,
  type CropFractions,
  type ImageSize,
} from './crop';

/** Frame pixels one arrow key press moves the photo, in the arrow's direction. */
const KEY_STEP = 12;
const KEY_ZOOM = 1.15;
const PAN: Readonly<Record<string, [number, number]>> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
};
const ZOOM_IN = new Set(['+', '=']);
const ZOOM_OUT = new Set(['-', '_']);

function distance(points: { x: number; y: number }[]): number {
  const [a, b] = points;
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}

/**
 * Frames a profile photo before it is saved, as the phone's cropper did in the app: the
 * photo moves under a square frame with a round guide (drag, pinch, wheel, slider, or the
 * keyboard). "Use photo" hands back the square as fractions of the image.
 */
export function CropDialog({
  file,
  busy,
  error,
  onUse,
  onCancel,
}: {
  file: Blob;
  busy: boolean;
  error?: string | null;
  onUse: (crop: CropFractions) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const frame = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [size, setSize] = useState<ImageSize | null>(null);
  const [crop, setCrop] = useState<Crop | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  // The object URL lives with the element, so a remount never shows a revoked one.
  useEffect(() => {
    const element = image.current;
    if (!element) return;
    const url = URL.createObjectURL(file);
    element.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const frameSize = () => frame.current?.clientWidth ?? 1;
  const pan = (dx: number, dy: number) =>
    setCrop((current) => (current && size ? panCrop(current, size, dx, dy, frameSize()) : current));
  const zoomBy = (factor: number) =>
    setCrop((current) =>
      current && size ? zoomCrop(current, size, current.zoom * factor) : current,
    );

  // A wheel listener that may cancel the page scroll (React's onWheel is passive).
  useEffect(() => {
    const element = frame.current;
    if (!element || !size) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.002);
      setCrop((current) => (current ? zoomCrop(current, size, current.zoom * factor) : current));
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [size]);

  const side = crop && size ? sideOf(crop, size) : 1;
  const placement =
    crop && size
      ? {
          width: `${(size.width / side) * 100}%`,
          left: `${(-(crop.cx - side / 2) / side) * 100}%`,
          top: `${(-(crop.cy - side / 2) / side) * 100}%`,
        }
      : undefined;

  return (
    <ConfirmDialog
      title={t('web.profile.crop.title')}
      body={t('web.profile.crop.hint')}
      confirmLabel={t('web.profile.crop.use')}
      cancelLabel={t('profile.cancel')}
      busy={busy}
      confirmDisabled={!crop}
      error={error}
      onConfirm={() => {
        if (crop && size) onUse(cropFractions(crop, size));
      }}
      onCancel={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        ref={frame}
        tabIndex={0}
        role="group"
        aria-label={t('web.profile.crop.area')}
        className="relative aspect-square w-full cursor-grab touch-none overflow-hidden rounded-2xl bg-ink/10 outline-offset-2 select-none active:cursor-grabbing"
        onKeyDown={(event) => {
          const step = PAN[event.key];
          if (step) pan(step[0], step[1]);
          else if (ZOOM_IN.has(event.key)) zoomBy(KEY_ZOOM);
          else if (ZOOM_OUT.has(event.key)) zoomBy(1 / KEY_ZOOM);
          else return;
          event.preventDefault();
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        }}
        onPointerMove={(event) => {
          const previous = pointers.current.get(event.pointerId);
          if (!previous) return;
          const before = distance([...pointers.current.values()]);
          pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          if (pointers.current.size === 1) {
            pan(event.clientX - previous.x, event.clientY - previous.y);
            return;
          }
          const after = distance([...pointers.current.values()]);
          if (before > 0 && after > 0) zoomBy(after / before);
        }}
        onPointerUp={(event) => pointers.current.delete(event.pointerId)}
        onPointerCancel={(event) => pointers.current.delete(event.pointerId)}
      >
        <img
          ref={image}
          alt=""
          draggable={false}
          className="absolute max-w-none"
          style={placement ?? { visibility: 'hidden' }}
          onLoad={(event) => {
            const loaded = {
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            };
            setSize(loaded);
            setCrop(initialCrop(loaded));
          }}
        />
        {/* The avatar is round: the corners outside it are dimmed. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] ring-2 ring-white/80"
        />
      </div>
      <input
        type="range"
        min={1}
        max={MAX_ZOOM}
        step={0.01}
        value={crop?.zoom ?? 1}
        disabled={!crop}
        aria-label={t('web.profile.crop.zoom')}
        className="w-full accent-accent"
        onChange={(event) => {
          const zoom = Number(event.target.value);
          setCrop((current) => (current && size ? zoomCrop(current, size, zoom) : current));
        }}
      />
    </ConfirmDialog>
  );
}
