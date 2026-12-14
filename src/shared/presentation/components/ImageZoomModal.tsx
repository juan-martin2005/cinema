import * as Dialog from '@radix-ui/react-dialog';
import { MagnifyingGlassMinus, MagnifyingGlassPlus, X } from '@phosphor-icons/react';
import { type CSSProperties, type SyntheticEvent, useMemo, useRef, useState } from 'react';

export interface ImageZoomOriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface ImageZoomModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  src: string | null;
  alt: string;
  caption?: string;
  originRect?: ImageZoomOriginRect | null;
}

const ZOOM_STEPS = [1, 1.25, 1.5, 2, 2.5] as const;

export function ImageZoomModal({
  open,
  onOpenChange,
  src,
  alt,
  caption = 'Vista previa de imagen',
  originRect = null,
}: ImageZoomModalProps) {
  const [zoomIndex, setZoomIndex] = useState(0);
  const [baseSize, setBaseSize] = useState<{ width: number; height: number } | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const zoomLevel = ZOOM_STEPS[zoomIndex];

  const originStyle = useMemo<CSSProperties>(() => {
    if (!originRect || typeof window === 'undefined') {
      return {
        '--zoom-origin-x': '0px',
        '--zoom-origin-y': '0px',
        '--zoom-origin-scale': '0.88',
      } as CSSProperties;
    }

    const viewportCenterX = window.innerWidth / 2;
    const viewportCenterY = window.innerHeight / 2;
    const originCenterX = originRect.left + originRect.width / 2;
    const originCenterY = originRect.top + originRect.height / 2;
    const targetWidth = Math.min(window.innerWidth * 0.94, 860);
    const targetHeight = Math.min(window.innerHeight * 0.9, 760);
    const rawScale = Math.max(originRect.width / targetWidth, originRect.height / targetHeight);
    const clampedScale = Math.min(0.85, Math.max(0.12, rawScale));

    return {
      '--zoom-origin-x': `${Math.round(originCenterX - viewportCenterX)}px`,
      '--zoom-origin-y': `${Math.round(originCenterY - viewportCenterY)}px`,
      '--zoom-origin-scale': clampedScale.toFixed(3),
    } as CSSProperties;
  }, [originRect]);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setZoomIndex(0);
      setBaseSize(null);
    }
    onOpenChange(nextOpen);
  }

  function handleImageLoad(event: SyntheticEvent<HTMLImageElement>) {
    const img = event.currentTarget;
    if (!img.naturalWidth || !img.naturalHeight) {
      return;
    }
    const vp = viewportRef.current;
    const availW = Math.max((vp?.clientWidth ?? 760) - 32, 220);
    const availH = Math.max((vp?.clientHeight ?? 540) - 32, 220);
    const fitRatio = Math.min(availW / img.naturalWidth, availH / img.naturalHeight);
    setBaseSize({
      width: Math.max(1, Math.round(img.naturalWidth * fitRatio)),
      height: Math.max(1, Math.round(img.naturalHeight * fitRatio)),
    });
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="animate-fade-in fixed inset-0 z-50 bg-black/75" />
        <Dialog.Content
          style={originStyle}
          className="animate-zoom-from-origin fixed top-1/2 left-1/2 z-50 flex h-[min(90vh,760px)] w-[min(94vw,860px)] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-[var(--text-primary)] shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="truncate font-display text-base font-semibold text-[var(--text-primary)]">
                {caption}
              </Dialog.Title>
              <Dialog.Description className="sr-only">
                Vista ampliada de la imagen seleccionada con controles de zoom.
              </Dialog.Description>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={zoomIndex === 0}
                onClick={() => setZoomIndex((idx) => Math.max(0, idx - 1))}
                aria-label="Alejar imagen"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <MagnifyingGlassMinus size={16} aria-hidden="true" />
              </button>
              <span className="min-w-12 text-center tabular-nums text-xs font-semibold text-[var(--text-secondary)]">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                disabled={zoomIndex === ZOOM_STEPS.length - 1}
                onClick={() => setZoomIndex((idx) => Math.min(ZOOM_STEPS.length - 1, idx + 1))}
                aria-label="Acercar imagen"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <MagnifyingGlassPlus size={16} aria-hidden="true" />
              </button>
              {zoomIndex > 0 ? (
                <button
                  type="button"
                  onClick={() => setZoomIndex(0)}
                  className="ml-1 inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  Restablecer
                </button>
              ) : null}
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Cerrar vista ampliada"
                  className="ml-1 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>
          </div>

          {src ? (
            <div
              ref={viewportRef}
              className="flex min-h-0 flex-1 overflow-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
            >
              <div
                className={
                  baseSize
                    ? 'm-auto flex shrink-0 items-center justify-center'
                    : 'm-auto flex h-full w-full items-center justify-center'
                }
              >
                <img
                  src={src}
                  alt={alt}
                  onLoad={handleImageLoad}
                  style={
                    baseSize
                      ? {
                          width: `${Math.round(baseSize.width * zoomLevel)}px`,
                          height: `${Math.round(baseSize.height * zoomLevel)}px`,
                          maxWidth: 'none',
                        }
                      : zoomLevel === 1
                        ? undefined
                        : {
                            transform: `scale(${zoomLevel})`,
                            transformOrigin: 'center center',
                          }
                  }
                  className={
                    baseSize
                      ? 'block rounded-lg object-contain shadow-md transition-[width,height] duration-150 ease-out'
                      : 'block max-h-full max-w-full rounded-lg object-contain shadow-md'
                  }
                />
              </div>
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
