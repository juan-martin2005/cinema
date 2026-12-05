import { minutesUntil } from '@/shared/domain/value-objects/LimaDateTime';

export const SHOWTIME_OPENING_HOUR = 10;
export const SHOWTIME_CLOSING_HOUR = 23;
export const BOOKING_CUTOFF_MINUTES = 35;

export function isValidShowTimeStartHour(isoLocal: string): boolean {
  const match = /T(\d{2}):(\d{2})/.exec(isoLocal);
  if (!match) return false;
  const hour = Number(match[1]);
  return hour >= SHOWTIME_OPENING_HOUR && hour < SHOWTIME_CLOSING_HOUR;
}

export function canBookShowTime(startTimeIso: string, now: Date = new Date()): boolean {
  return minutesUntil(startTimeIso, now) >= BOOKING_CUTOFF_MINUTES;
}
