const LIMA_TIME_ZONE = 'America/Lima';

const DATE_SHORT_FORMATTER = new Intl.DateTimeFormat('es-PE', {
  timeZone: LIMA_TIME_ZONE,
  weekday: 'short',
  day: '2-digit',
  month: 'short',
});

const DATE_LONG_FORMATTER = new Intl.DateTimeFormat('es-PE', {
  timeZone: LIMA_TIME_ZONE,
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

const TIME_FORMATTER = new Intl.DateTimeFormat('es-PE', {
  timeZone: LIMA_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const DATETIME_FORMATTER = new Intl.DateTimeFormat('es-PE', {
  timeZone: LIMA_TIME_ZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/**
 * Parses backend LocalDateTime strings (e.g. "2026-08-22T14:30:00" without offset)
 * assuming America/Lima (-05:00) so browser timezone never shifts showtimes.
 */
export function parseLimaDateTime(isoLocal: string): Date {
  const trimmed = isoLocal.trim();
  if (/([zZ]|[+-]\d{2}:\d{2})$/.test(trimmed)) {
    return new Date(trimmed);
  }
  return new Date(`${trimmed}-05:00`);
}

export function formatLimaTime(isoLocal: string): string {
  const date = parseLimaDateTime(isoLocal);
  if (Number.isNaN(date.getTime())) return isoLocal;
  return TIME_FORMATTER.format(date);
}

export function formatLimaShortDate(isoLocal: string): string {
  const date = parseLimaDateTime(isoLocal);
  if (Number.isNaN(date.getTime())) return isoLocal;
  return DATE_SHORT_FORMATTER.format(date);
}

export function formatLimaLongDate(isoLocal: string): string {
  const date = parseLimaDateTime(isoLocal);
  if (Number.isNaN(date.getTime())) return isoLocal;
  return DATE_LONG_FORMATTER.format(date);
}

export function formatLimaDateTime(isoLocal: string): string {
  const date = parseLimaDateTime(isoLocal);
  if (Number.isNaN(date.getTime())) return isoLocal;
  return DATETIME_FORMATTER.format(date);
}

export function getLimaDateKey(isoLocal: string): string {
  return isoLocal.slice(0, 10);
}

export function minutesUntil(isoLocal: string, now: Date = new Date()): number {
  const target = parseLimaDateTime(isoLocal);
  return Math.floor((target.getTime() - now.getTime()) / 60000);
}

export function secondsUntil(isoLocal: string, now: Date = new Date()): number {
  const target = parseLimaDateTime(isoLocal);
  return Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
