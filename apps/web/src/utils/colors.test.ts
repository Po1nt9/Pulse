import { describe, expect, it } from 'vitest';
import { getStatusClass, getStatusColor, getStatusDotClass } from './colors';

// These three functions share one piece of business logic: the threshold
// ladder that decides whether a provider's usage is "ok / warning / danger".
// The thresholds (>=70 warning, >=90 danger) drive every status indicator in
// the UI — a regression here would silently hide at-risk balances or cry wolf.

describe('getStatusColor', () => {
  it('returns green for usage strictly below 70%', () => {
    expect(getStatusColor(0)).toBe('#34c759');
    expect(getStatusColor(69)).toBe('#34c759');
    expect(getStatusColor(69.99)).toBe('#34c759');
  });

  it('switches to amber at exactly 70 (threshold is >=)', () => {
    expect(getStatusColor(70)).toBe('#F59E0B');
    expect(getStatusColor(71)).toBe('#F59E0B');
    expect(getStatusColor(89.99)).toBe('#F59E0B');
  });

  it('switches to red at exactly 90', () => {
    expect(getStatusColor(90)).toBe('#EF4444');
    expect(getStatusColor(100)).toBe('#EF4444');
  });
});

describe('getStatusClass', () => {
  it('maps the three threshold bands to text-status-* classes', () => {
    expect(getStatusClass(0)).toBe('text-status-ok');
    expect(getStatusClass(69.99)).toBe('text-status-ok');

    expect(getStatusClass(70)).toBe('text-status-warning');
    expect(getStatusClass(89.99)).toBe('text-status-warning');

    expect(getStatusClass(90)).toBe('text-status-danger');
    expect(getStatusClass(100)).toBe('text-status-danger');
  });
});

describe('getStatusDotClass', () => {
  it('maps the three threshold bands to bg-status-* classes', () => {
    expect(getStatusDotClass(0)).toBe('bg-status-ok');
    expect(getStatusDotClass(69.99)).toBe('bg-status-ok');

    expect(getStatusDotClass(70)).toBe('bg-status-warning');
    expect(getStatusDotClass(89.99)).toBe('bg-status-warning');

    expect(getStatusDotClass(90)).toBe('bg-status-danger');
    expect(getStatusDotClass(100)).toBe('bg-status-danger');
  });
});

describe('threshold consistency across the three accessors', () => {
  // If someone bumps the 70/90 threshold in one function but not the others,
  // the dot, the text and the hex color would disagree. Pin them together.
  it('all three agree on the ok/warning/danger bands at the boundaries', () => {
    for (const pct of [0, 69.99, 70, 89.99, 90, 100]) {
      const color = getStatusColor(pct);
      const cls = getStatusClass(pct);
      const dot = getStatusDotClass(pct);

      if (color === '#34c759') {
        expect(cls).toBe('text-status-ok');
        expect(dot).toBe('bg-status-ok');
      } else if (color === '#F59E0B') {
        expect(cls).toBe('text-status-warning');
        expect(dot).toBe('bg-status-warning');
      } else {
        expect(color).toBe('#EF4444');
        expect(cls).toBe('text-status-danger');
        expect(dot).toBe('bg-status-danger');
      }
    }
  });
});
