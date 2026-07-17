import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  formatPercentage,
  formatNumber,
  formatDate,
  timeRangeLabel,
} from './format';

// Unit tests for apps/web/src/utils/format.ts.
//
// These functions are consumed by BalanceDisplay, MetricToggle, and
// ProviderCard, and they encode the 1K / 1M abbreviation thresholds used
// across the entire balance/usage UI. A regression in the boundary
// comparisons (e.g. `>= 1000` flipping to `> 1000`) would silently corrupt
// how every monetary figure is rendered, so the boundary cases below are the
// core of the suite.

describe('formatCurrency', () => {
  it('formats values below 1000 as a plain number with currency suffix', () => {
    expect(formatCurrency(0)).toBe('0.00 USD');
    expect(formatCurrency(42.5)).toBe('42.50 USD');
    // Just below the K threshold — must NOT be abbreviated.
    expect(formatCurrency(999.99)).toBe('999.99 USD');
  });

  it('uses the K suffix at and above 1000', () => {
    // Exact lower boundary.
    expect(formatCurrency(1000)).toBe('1.00K USD');
    expect(formatCurrency(1500)).toBe('1.50K USD');
    // Just below the M threshold — still K, never plain or M.
    expect(formatCurrency(999999)).toBe('1000.00K USD');
  });

  it('uses the M suffix at and above 1000000', () => {
    // Exact lower boundary.
    expect(formatCurrency(1000000)).toBe('1.00M USD');
    expect(formatCurrency(2500000)).toBe('2.50M USD');
  });

  it('honours an explicit currency argument', () => {
    expect(formatCurrency(1000, 'CNY')).toBe('1.00K CNY');
    expect(formatCurrency(2000000, 'EUR')).toBe('2.00M EUR');
  });

  it('does NOT abbreviate negative values (the >= comparisons are unsigned)', () => {
    // Documents existing behaviour: -5000 fails both `>= 1000` and
    // `>= 1000000`, so it falls through to the plain branch even though its
    // magnitude would normally trigger the K suffix. A negative balance
    // (e.g. provider overage) therefore renders as a full-width number.
    // Pinning this prevents a silent change if the comparison is ever
    // guarded with abs().
    expect(formatCurrency(-5000)).toBe('-5000.00 USD');
  });
});

describe('formatPercentage', () => {
  it('formats with one decimal place and a percent sign', () => {
    expect(formatPercentage(0)).toBe('0.0%');
    expect(formatPercentage(100)).toBe('100.0%');
    expect(formatPercentage(50)).toBe('50.0%');
  });

  it('rounds to one decimal place', () => {
    // 33.333 -> 33.3 (rounds down), 66.66 -> 66.7 (rounds up).
    expect(formatPercentage(33.333)).toBe('33.3%');
    expect(formatPercentage(66.66)).toBe('66.7%');
  });
});

describe('formatNumber', () => {
  it('returns the raw string for values below 1000', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(999)).toBe('999');
  });

  it('uses the K suffix at and above 1000', () => {
    expect(formatNumber(1000)).toBe('1.0K');
    expect(formatNumber(1500)).toBe('1.5K');
  });

  it('uses the M suffix at and above 1000000', () => {
    expect(formatNumber(1000000)).toBe('1.0M');
    expect(formatNumber(2500000)).toBe('2.5M');
  });
});

describe('formatDate', () => {
  it('returns a non-empty localized string for a valid ISO date', () => {
    const result = formatDate('2026-06-21T14:30:00Z');
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
    // Should not be the sentinel "Invalid Date" for a valid input.
    expect(result).not.toBe('Invalid Date');
  });

  it('produces "Invalid Date" for unparseable input', () => {
    // Documents a real risk: formatDate does not guard against bad input, so
    // malformed timestamps from a provider response surface directly to the
    // UI as the literal string "Invalid Date". This test pins that behaviour
    // so any future hardening is intentional and visible.
    expect(formatDate('not-a-date')).toBe('Invalid Date');
  });
});

describe('timeRangeLabel', () => {
  it('maps each known range key to its localized label', () => {
    expect(timeRangeLabel('recent')).toBe('近期');
    expect(timeRangeLabel('today')).toBe('今日');
    expect(timeRangeLabel('week')).toBe('本周');
    expect(timeRangeLabel('month')).toBe('本月');
  });

  it('passes unknown keys through unchanged as a fallback', () => {
    expect(timeRangeLabel('quarter')).toBe('quarter');
    expect(timeRangeLabel('')).toBe('');
  });
});
