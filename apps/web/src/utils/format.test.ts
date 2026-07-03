import { describe, expect, it } from 'vitest';
import {
  formatCurrency,
  formatNumber,
  formatPercentage,
  timeRangeLabel,
} from './format';

describe('formatCurrency', () => {
  it('formats values below 1K with the raw number and currency suffix', () => {
    expect(formatCurrency(0)).toBe('0.00 USD');
    expect(formatCurrency(12.5)).toBe('12.50 USD');
    expect(formatCurrency(999.99)).toBe('999.99 USD');
  });

  it('switches to the K suffix at exactly 1000 (threshold is >=)', () => {
    // Boundary: 1000 must use the K branch, not the raw branch.
    expect(formatCurrency(1000)).toBe('1.00K USD');
    expect(formatCurrency(1500)).toBe('1.50K USD');
  });

  it('switches to the M suffix at exactly 1,000,000', () => {
    expect(formatCurrency(1000000)).toBe('1.00M USD');
    expect(formatCurrency(2_500_000)).toBe('2.50M USD');
  });

  it('honours an explicit currency argument', () => {
    expect(formatCurrency(1500, 'CNY')).toBe('1.50K CNY');
    expect(formatCurrency(12.5, 'CNY')).toBe('12.50 CNY');
  });

  it('does not produce a negative-zero style output for zero', () => {
    expect(formatCurrency(0, 'USD')).not.toContain('-');
  });
});

describe('formatNumber', () => {
  it('returns the plain string for values below 1000', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(42)).toBe('42');
    expect(formatNumber(999)).toBe('999');
  });

  it('uses one-decimal K formatting at and above 1000', () => {
    expect(formatNumber(1000)).toBe('1.0K');
    expect(formatNumber(1500)).toBe('1.5K');
  });

  it('uses one-decimal M formatting at and above 1,000,000', () => {
    expect(formatNumber(1000000)).toBe('1.0M');
    expect(formatNumber(2_300_000)).toBe('2.3M');
  });
});

describe('formatPercentage', () => {
  it('formats with one decimal place and a percent sign', () => {
    expect(formatPercentage(0)).toBe('0.0%');
    expect(formatPercentage(50)).toBe('50.0%');
    expect(formatPercentage(100)).toBe('100.0%');
  });

  it('rounds to one decimal', () => {
    // Values chosen to avoid IEEE-754 representation edge cases around 0.55.
    expect(formatPercentage(50.54)).toBe('50.5%');
    expect(formatPercentage(50.58)).toBe('50.6%');
  });
});

describe('timeRangeLabel', () => {
  it('maps each known TimeRange key to its localized label', () => {
    expect(timeRangeLabel('recent')).toBe('近期');
    expect(timeRangeLabel('today')).toBe('今日');
    expect(timeRangeLabel('week')).toBe('本周');
    expect(timeRangeLabel('month')).toBe('本月');
  });

  it('falls back to the raw input for unknown ranges', () => {
    // The fallback is what every consumer sees if a new range is added
    // upstream without a matching label here — verify it passes through.
    expect(timeRangeLabel('quarter')).toBe('quarter');
    expect(timeRangeLabel('')).toBe('');
  });
});
