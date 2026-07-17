import { describe, it, expect } from 'vitest';
import {
  getStatusColor,
  getStatusClass,
  getStatusDotClass,
} from './colors';

// Unit tests for apps/web/src/utils/colors.ts.
//
// These three functions drive StatusIndicator — the user-facing signal for
// when a provider balance is approaching exhaustion. The thresholds (>= 90
// danger, >= 70 warning, otherwise ok) are business-critical: an off-by-one
// (>= vs >) would silently demote a 90%-consumed account from "danger" to
// "warning", hiding an imminent outage from the user. The boundary cases
// below are the heart of the suite; all three functions share the same
// threshold logic, so each is exercised at the same boundaries.

describe('getStatusColor', () => {
  it('returns the danger color at and above 90', () => {
    expect(getStatusColor(90)).toBe('#EF4444');
    expect(getStatusColor(100)).toBe('#EF4444');
  });

  it('returns the warning color in the [70, 90) band', () => {
    // Exact lower boundary is warning.
    expect(getStatusColor(70)).toBe('#F59E0B');
    expect(getStatusColor(89.99)).toBe('#F59E0B');
  });

  it('returns the ok color below 70', () => {
    expect(getStatusColor(0)).toBe('#34c759');
    expect(getStatusColor(50)).toBe('#34c759');
    // Just under the warning boundary must stay ok.
    expect(getStatusColor(69.99)).toBe('#34c759');
  });

  it('treats negative percentages as ok (below 70)', () => {
    // Documents behaviour: no lower-bound clamp. A negative value (e.g. from
    // a malformed provider response) renders as ok rather than erroring.
    expect(getStatusColor(-5)).toBe('#34c759');
  });
});

describe('getStatusClass', () => {
  it('returns the danger class at and above 90', () => {
    expect(getStatusClass(90)).toBe('text-status-danger');
    expect(getStatusClass(95)).toBe('text-status-danger');
  });

  it('returns the warning class in the [70, 90) band', () => {
    expect(getStatusClass(70)).toBe('text-status-warning');
    expect(getStatusClass(89.99)).toBe('text-status-warning');
  });

  it('returns the ok class below 70', () => {
    expect(getStatusClass(69.99)).toBe('text-status-ok');
    expect(getStatusClass(0)).toBe('text-status-ok');
  });
});

describe('getStatusDotClass', () => {
  it('returns the danger dot class at and above 90', () => {
    expect(getStatusDotClass(90)).toBe('bg-status-danger');
    expect(getStatusDotClass(100)).toBe('bg-status-danger');
  });

  it('returns the warning dot class in the [70, 90) band', () => {
    expect(getStatusDotClass(70)).toBe('bg-status-warning');
    expect(getStatusDotClass(89.99)).toBe('bg-status-warning');
  });

  it('returns the ok dot class below 70', () => {
    expect(getStatusDotClass(69.99)).toBe('bg-status-ok');
    expect(getStatusDotClass(0)).toBe('bg-status-ok');
  });
});
