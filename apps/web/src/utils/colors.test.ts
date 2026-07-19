import { describe, it, expect } from 'vitest';
import { getStatusColor, getStatusClass, getStatusDotClass } from './colors';

// The three functions share the same threshold logic (>= 90 danger, >= 70 warning,
// else ok) and feed the status indicator UI across every provider card. An
// off-by-one on either threshold would visually misclassify a provider's health,
// so the boundary tests below pin both the transition points and the extremes.

describe('getStatusColor', () => {
  it('returns green for percentages below the 70 warning threshold', () => {
    expect(getStatusColor(0)).toBe('#34c759');
    expect(getStatusColor(69)).toBe('#34c759');
    expect(getStatusColor(69.9)).toBe('#34c759');
  });

  it('returns amber at and above 70 but below 90', () => {
    // Boundary: exactly 70 must cross into warning.
    expect(getStatusColor(70)).toBe('#F59E0B');
    expect(getStatusColor(89)).toBe('#F59E0B');
    expect(getStatusColor(89.9)).toBe('#F59E0B');
  });

  it('returns red at and above 90', () => {
    // Boundary: exactly 90 must cross into danger.
    expect(getStatusColor(90)).toBe('#EF4444');
    expect(getStatusColor(100)).toBe('#EF4444');
  });
});

describe('getStatusClass', () => {
  it('maps the ok band to text-status-ok', () => {
    expect(getStatusClass(0)).toBe('text-status-ok');
    expect(getStatusClass(69)).toBe('text-status-ok');
  });

  it('maps the warning band to text-status-warning with the 70 boundary inclusive', () => {
    expect(getStatusClass(70)).toBe('text-status-warning');
    expect(getStatusClass(89)).toBe('text-status-warning');
  });

  it('maps the danger band to text-status-danger with the 90 boundary inclusive', () => {
    expect(getStatusClass(90)).toBe('text-status-danger');
    expect(getStatusClass(100)).toBe('text-status-danger');
  });
});

describe('getStatusDotClass', () => {
  it('maps the ok band to bg-status-ok', () => {
    expect(getStatusDotClass(0)).toBe('bg-status-ok');
    expect(getStatusDotClass(69)).toBe('bg-status-ok');
  });

  it('maps the warning band to bg-status-warning with the 70 boundary inclusive', () => {
    expect(getStatusDotClass(70)).toBe('bg-status-warning');
    expect(getStatusDotClass(89)).toBe('bg-status-warning');
  });

  it('maps the danger band to bg-status-danger with the 90 boundary inclusive', () => {
    expect(getStatusDotClass(90)).toBe('bg-status-danger');
    expect(getStatusDotClass(100)).toBe('bg-status-danger');
  });
});

// Cross-function consistency: all three classifiers must agree on band
// boundaries. A regression that moved only one function's threshold (e.g.
// getStatusColor to >= 80 while the class functions stayed at >= 70) would
// produce a dot/icon colour that disagrees with its text colour.
describe('threshold consistency across the three classifiers', () => {
  const samples = [0, 69, 70, 89, 90, 100];
  it('uses identical band boundaries for color, class, and dot class', () => {
    for (const p of samples) {
      const band =
        p >= 90 ? 'danger' : p >= 70 ? 'warning' : 'ok';
      expect(getStatusColor(p)).toMatch(
        band === 'danger' ? /EF4444/ : band === 'warning' ? /F59E0B/ : /34c759/,
      );
      expect(getStatusClass(p)).toContain(band);
      expect(getStatusDotClass(p)).toContain(band);
    }
  });
});
