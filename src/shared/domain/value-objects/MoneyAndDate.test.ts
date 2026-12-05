import { describe, expect, it } from 'vitest';
import {
  formatCountdown,
  formatLimaTime,
  minutesUntil,
  parseLimaDateTime,
} from './LimaDateTime';
import { Money, roundCurrency } from './Money';

describe('Money', () => {
  it('formats PEN currency and rounds accurately', () => {
    const unit = Money.pen(18.5);
    const total = unit.multiply(3);
    expect(total.amount).toBe(55.5);
    expect(total.currency).toBe('PEN');
    expect(total.format()).toContain('55.50');
    expect(roundCurrency(10.005)).toBe(10.01);
  });
});

describe('LimaDateTime', () => {
  it('parses local datetime in America/Lima (-05:00)', () => {
    const parsed = parseLimaDateTime('2026-08-22T14:30:00');
    expect(parsed.toISOString()).toBe('2026-08-22T19:30:00.000Z');
    expect(formatLimaTime('2026-08-22T14:30:00')).toBe('14:30');
  });

  it('computes minutesUntil and formats countdown', () => {
    const now = new Date('2026-08-22T18:50:00.000Z'); // 13:50 Lima
    expect(minutesUntil('2026-08-22T14:30:00', now)).toBe(40);
    expect(formatCountdown(125)).toBe('02:05');
    expect(formatCountdown(-5)).toBe('00:00');
  });
});
