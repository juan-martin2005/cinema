import { describe, expect, it } from 'vitest';
import {
  estimateBookingAmounts,
  MAX_SEATS_PER_BOOKING,
  validateSeatSelectionCount,
} from './bookingRules';
import { isValidShowTimeStartHour } from '@/modules/showtimes/domain/rules/showTimeRules';

describe('bookingRules', () => {
  it('validates seat count between 1 and 10', () => {
    expect(validateSeatSelectionCount([])).not.toBeNull();
    expect(validateSeatSelectionCount(['s1'])).toBeNull();
    const tooMany = Array.from({ length: MAX_SEATS_PER_BOOKING + 1 }, (_, i) => `s${i}`);
    expect(validateSeatSelectionCount(tooMany)).not.toBeNull();
  });

  it('computes subtotal, tax and total in PEN', () => {
    const estimate = estimateBookingAmounts(18, 2, 0.18);
    expect(estimate.subTotal).toBe(36);
    expect(estimate.tax).toBe(6.48);
    expect(estimate.total).toBe(42.48);
  });
});

describe('showTimeRules', () => {
  it('allows hours between 10:00 and 22:59 only', () => {
    expect(isValidShowTimeStartHour('2026-08-22T10:00:00')).toBe(true);
    expect(isValidShowTimeStartHour('2026-08-22T22:59:00')).toBe(true);
    expect(isValidShowTimeStartHour('2026-08-22T09:59:00')).toBe(false);
    expect(isValidShowTimeStartHour('2026-08-22T23:00:00')).toBe(false);
  });
});
