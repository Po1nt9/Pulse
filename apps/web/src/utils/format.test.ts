import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  formatPercentage,
  formatNumber,
  formatDate,
  timeRangeLabel,
} from './format';

describe('formatCurrency', () => {
  it('formats millions with M suffix', () => {
    expect(formatCurrency(1_500_000)).toBe('1.50M USD');
  });

  it('formats exactly 1,000,000 as M (inclusive threshold)', () => {
    expect(formatCurrency(1_000_000)).toBe('1.00M USD');
  });

  it('formats thousands with K suffix', () => {
    expect(formatCurrency(12_500)).toBe('12.50K USD');
  });

  it('formats exactly 1,000 as K (inclusive threshold)', () => {
    expect(formatCurrency(1_000)).toBe('1.00K USD');
  });

  it('formats sub-thousand values without suffix', () => {
    expect(formatCurrency(999.99)).toBe('999.99 USD');
  });

  it('formats zero', () => {
    expect(formatCurrency(0)).toBe('0.00 USD');
  });

  it('honours a custom currency code', () => {
    expect(formatCurrency(2_500, 'CNY')).toBe('2.50K CNY');
  });

  it('just below the 1K boundary does not use K suffix', () => {
    expect(formatCurrency(999.999)).toBe('1000.00 USD');
  });

  it('just below the 1M boundary still uses K suffix', () => {
    expect(formatCurrency(999_999.99)).toBe('1000.00K USD');
  });
});

describe('formatPercentage', () => {
  it('appends a percent sign with one decimal', () => {
    expect(formatPercentage(42.56)).toBe('42.6%');
  });

  it('formats zero', () => {
    expect(formatPercentage(0)).toBe('0.0%');
  });

  it('formats whole numbers', () => {
    expect(formatPercentage(100)).toBe('100.0%');
  });

  it('keeps negative values signed', () => {
    expect(formatPercentage(-3.2)).toBe('-3.2%');
  });
});

describe('formatNumber', () => {
  it('formats millions with M suffix', () => {
    expect(formatNumber(2_400_000)).toBe('2.4M');
  });

  it('formats exactly 1,000,000 as M (inclusive threshold)', () => {
    expect(formatNumber(1_000_000)).toBe('1.0M');
  });

  it('formats thousands with K suffix', () => {
    expect(formatNumber(15_000)).toBe('15.0K');
  });

  it('formats exactly 1,000 as K (inclusive threshold)', () => {
    expect(formatNumber(1_000)).toBe('1.0K');
  });

  it('returns plain string for small numbers', () => {
    expect(formatNumber(42)).toBe('42');
  });

  it('formats zero as "0"', () => {
    expect(formatNumber(0)).toBe('0');
  });

  it('just below 1K stays unsuffixed', () => {
    expect(formatNumber(999)).toBe('999');
  });
});

describe('formatDate', () => {
  it('returns a non-empty string for a valid ISO date', () => {
    const out = formatDate('2026-06-21T10:30:00Z');
    expect(typeof out).toBe('string');
    expect(out.length).toBeGreaterThan(0);
  });

  it('includes the day of month for a known date', () => {
    const out = formatDate('2026-06-21T10:30:00Z');
    expect(out).toContain('21');
  });

  it('produces "Invalid Date" for malformed input rather than throwing', () => {
    expect(() => formatDate('not-a-date')).not.toThrow();
    expect(formatDate('not-a-date')).toBe('Invalid Date');
  });
});

describe('timeRangeLabel', () => {
  it('maps each known range to its Chinese label', () => {
    expect(timeRangeLabel('recent')).toBe('近期');
    expect(timeRangeLabel('today')).toBe('今日');
    expect(timeRangeLabel('week')).toBe('本周');
    expect(timeRangeLabel('month')).toBe('本月');
  });

  it('falls back to the raw input for unknown ranges', () => {
    expect(timeRangeLabel('quarter')).toBe('quarter');
  });

  it('falls back to empty string for empty input', () => {
    expect(timeRangeLabel('')).toBe('');
  });
});
