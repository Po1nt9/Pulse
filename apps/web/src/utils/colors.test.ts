import { describe, it, expect } from 'vitest';
import {
  getStatusColor,
  getStatusClass,
  getStatusDotClass,
} from './colors';

describe('getStatusColor', () => {
  it('returns red for values at or above the danger threshold (90)', () => {
    expect(getStatusColor(90)).toBe('#EF4444');
    expect(getStatusColor(100)).toBe('#EF4444');
  });

  it('returns amber for values at or above the warning threshold (70) but below 90', () => {
    expect(getStatusColor(70)).toBe('#F59E0B');
    expect(getStatusColor(89.999)).toBe('#F59E0B');
  });

  it('returns green for values below 70', () => {
    expect(getStatusColor(69.999)).toBe('#34c759');
    expect(getStatusColor(0)).toBe('#34c759');
  });

  it('treats the boundary 90 as danger, not warning', () => {
    // Off-by-one regression guard: 90 must be danger.
    expect(getStatusColor(90)).not.toBe('#F59E0B');
  });

  it('treats the boundary 70 as warning, not ok', () => {
    expect(getStatusColor(70)).not.toBe('#34c759');
  });
});

describe('getStatusClass', () => {
  it('returns the danger class at/above 90', () => {
    expect(getStatusClass(90)).toBe('text-status-danger');
    expect(getStatusClass(95)).toBe('text-status-danger');
  });

  it('returns the warning class at/above 70 and below 90', () => {
    expect(getStatusClass(70)).toBe('text-status-warning');
    expect(getStatusClass(80)).toBe('text-status-warning');
  });

  it('returns the ok class below 70', () => {
    expect(getStatusClass(0)).toBe('text-status-ok');
    expect(getStatusClass(69.99)).toBe('text-status-ok');
  });
});

describe('getStatusDotClass', () => {
  it('returns the danger dot class at/above 90', () => {
    expect(getStatusDotClass(90)).toBe('bg-status-danger');
    expect(getStatusDotClass(100)).toBe('bg-status-danger');
  });

  it('returns the warning dot class at/above 70 and below 90', () => {
    expect(getStatusDotClass(70)).toBe('bg-status-warning');
    expect(getStatusDotClass(89)).toBe('bg-status-warning');
  });

  it('returns the ok dot class below 70', () => {
    expect(getStatusDotClass(0)).toBe('bg-status-ok');
    expect(getStatusDotClass(69)).toBe('bg-status-ok');
  });
});

describe('status helpers stay in sync', () => {
  // The three helpers must agree on bucket boundaries — a refactor that
  // changes one without the others would show a green dot on a red label.
  it.each([
    [50, 'ok'],
    [70, 'warning'],
    [89.99, 'warning'],
    [90, 'danger'],
    [100, 'danger'],
  ])('classifies %s as %s across all three helpers', (pct, bucket) => {
    const color = getStatusColor(pct);
    const cls = getStatusClass(pct);
    const dot = getStatusDotClass(pct);
    if (bucket === 'ok') {
      expect(color).toBe('#34c759');
      expect(cls).toBe('text-status-ok');
      expect(dot).toBe('bg-status-ok');
    } else if (bucket === 'warning') {
      expect(color).toBe('#F59E0B');
      expect(cls).toBe('text-status-warning');
      expect(dot).toBe('bg-status-warning');
    } else {
      expect(color).toBe('#EF4444');
      expect(cls).toBe('text-status-danger');
      expect(dot).toBe('bg-status-danger');
    }
  });
});
