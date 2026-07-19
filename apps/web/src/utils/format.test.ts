import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  formatPercentage,
  formatNumber,
  formatDate,
  timeRangeLabel,
} from './format';

describe('formatCurrency', () => {
  it('formats values below 1000 with two decimals and currency suffix', () => {
    expect(formatCurrency(0)).toBe('0.00 USD');
    expect(formatCurrency(999)).toBe('999.00 USD');
    expect(formatCurrency(99.999)).toBe('100.00 USD'); // toFixed(2) rounds
  });

  it('formats values in the thousands range with K suffix', () => {
    // Boundary: exactly 1000 crosses into the K branch.
    expect(formatCurrency(1000)).toBe('1.00K USD');
    expect(formatCurrency(1500)).toBe('1.50K USD');
    // Just below the millions boundary stays in K.
    expect(formatCurrency(999999)).toBe('1000.00K USD');
  });

  it('formats values at and above one million with M suffix', () => {
    // Boundary: exactly 1000000 crosses into the M branch.
    expect(formatCurrency(1000000)).toBe('1.00M USD');
    expect(formatCurrency(2_500_000)).toBe('2.50M USD');
  });

  it('honours a custom currency argument', () => {
    expect(formatCurrency(100, 'CNY')).toBe('100.00 CNY');
    expect(formatCurrency(5000, 'EUR')).toBe('5.00K EUR');
  });
});

describe('formatPercentage', () => {
  it('formats with one decimal place and a percent sign', () => {
    expect(formatPercentage(50)).toBe('50.0%');
    expect(formatPercentage(0)).toBe('0.0%');
  });

  it('rounds to one decimal place', () => {
    expect(formatPercentage(33.33)).toBe('33.3%');
    expect(formatPercentage(33.35)).toBe('33.4%'); // round half up
    expect(formatPercentage(99.95)).toBe('100.0%');
  });

  it('preserves negative values', () => {
    // Negative percentages can arise from refunds / corrections and must
    // not be silently clamped — the UI relies on the sign for color logic.
    expect(formatPercentage(-5.5)).toBe('-5.5%');
  });
});

describe('formatNumber', () => {
  it('formats small values as plain strings', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(999)).toBe('999');
  });

  it('formats thousands with K suffix and one decimal', () => {
    expect(formatNumber(1000)).toBe('1.0K');
    expect(formatNumber(1500)).toBe('1.5K');
    expect(formatNumber(999999)).toBe('1000.0K');
  });

  it('formats millions with M suffix and one decimal', () => {
    expect(formatNumber(1000000)).toBe('1.0M');
    expect(formatNumber(2_400_000)).toBe('2.4M');
  });
});

describe('formatDate', () => {
  it('returns a localized, non-empty string for a valid ISO date', () => {
    const result = formatDate('2026-06-21T10:30:00Z');
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
    expect(result).not.toBe('Invalid Date');
  });

  it('returns "Invalid Date" for unparseable input', () => {
    // This is the value new Date('invalid').toLocaleDateString() yields in V8/Node;
    // it is what downstream UI components would render, so pin it to catch
    // accidental input-sanitisation regressions.
    expect(formatDate('not-a-real-date')).toBe('Invalid Date');
  });
});

describe('timeRangeLabel', () => {
  it('maps every known range key to its localized label', () => {
    expect(timeRangeLabel('recent')).toBe('近期');
    expect(timeRangeLabel('today')).toBe('今日');
    expect(timeRangeLabel('week')).toBe('本周');
    expect(timeRangeLabel('month')).toBe('本月');
  });

  it('falls back to the raw input for unknown keys', () => {
    // The fallback is a load-bearing behaviour: a new TimeRange variant added
    // to the backend without a matching label here must still render something
    // sensible rather than `undefined`.
    expect(timeRangeLabel('quarter')).toBe('quarter');
    expect(timeRangeLabel('')).toBe('');
    expect(timeRangeLabel('custom-range')).toBe('custom-range');
  });
});
