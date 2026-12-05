import { FilmSlate } from '@phosphor-icons/react';
import { useState } from 'react';

interface PosterImageProps {
  src: string | null | undefined;
  alt: string;
  title: string;
  width: number;
  height: number;
  priority?: boolean;
  className?: string;
}

export function PosterImage({
  src,
  alt,
  title,
  width,
  height,
  priority = false,
  className = '',
}: PosterImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasValidSrc = Boolean(src && src.trim().length > 0 && failedSrc !== src);

  if (!hasValidSrc) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--bg-subtle)] p-4 text-center text-[var(--text-secondary)] ${className}`}
      >
        <FilmSlate size={32} aria-hidden="true" />
        <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src!}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? undefined : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      onError={() => setFailedSrc(src!)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
