import { describe, it, expect } from 'vitest'
import { getStatusColor, getStatusClass, getStatusDotClass } from './colors'

// These three functions implement the SAME threshold contract that drives
// user-facing balance alerts (danger >= 90, warning >= 70, ok otherwise).
// An off-by-one at 70 or 90 would either silence low-balance warnings or
// cry wolf — both are product-stability regressions. The boundary values
// themselves are the regression guard.

describe('getStatusColor', () => {
  it('returns danger color at exactly 90 (lower danger bound)', () => {
    expect(getStatusColor(90)).toBe('#EF4444')
  })

  it('returns danger color above 90', () => {
    expect(getStatusColor(91)).toBe('#EF4444')
    expect(getStatusColor(100)).toBe('#EF4444')
  })

  it('returns warning color at exactly 70 (lower warning bound)', () => {
    expect(getStatusColor(70)).toBe('#F59E0B')
  })

  it('returns warning color between 70 and 89', () => {
    expect(getStatusColor(71)).toBe('#F59E0B')
    expect(getStatusColor(89)).toBe('#F59E0B')
  })

  it('returns ok color below 70', () => {
    expect(getStatusColor(69)).toBe('#34c759')
    expect(getStatusColor(0)).toBe('#34c759')
  })

  it('treats negative percentages as ok', () => {
    expect(getStatusColor(-1)).toBe('#34c759')
  })
})

describe('getStatusClass', () => {
  it('returns danger class at and above 90', () => {
    expect(getStatusClass(90)).toBe('text-status-danger')
    expect(getStatusClass(95)).toBe('text-status-danger')
  })

  it('returns warning class at and above 70 up to 89', () => {
    expect(getStatusClass(70)).toBe('text-status-warning')
    expect(getStatusClass(89)).toBe('text-status-warning')
  })

  it('returns ok class below 70', () => {
    expect(getStatusClass(69)).toBe('text-status-ok')
    expect(getStatusClass(0)).toBe('text-status-ok')
  })
})

describe('getStatusDotClass', () => {
  it('returns danger dot class at and above 90', () => {
    expect(getStatusDotClass(90)).toBe('bg-status-danger')
    expect(getStatusDotClass(100)).toBe('bg-status-danger')
  })

  it('returns warning dot class at and above 70 up to 89', () => {
    expect(getStatusDotClass(70)).toBe('bg-status-warning')
    expect(getStatusDotClass(89)).toBe('bg-status-warning')
  })

  it('returns ok dot class below 70', () => {
    expect(getStatusDotClass(69)).toBe('bg-status-ok')
    expect(getStatusDotClass(0)).toBe('bg-status-ok')
  })
})

// Cross-function consistency: the three functions must agree on the band for
// the same percentage. A drift here (e.g. one uses >70 while another uses >=70)
// would make the dot, text and chart color disagree on screen.
describe('threshold consistency across the three accessors', () => {
  const boundaries = [0, 69, 70, 71, 89, 90, 91, 100]
  it.each(boundaries)('agrees on the danger band at %i%%', (p) => {
    const inDanger = p >= 90
    expect(getStatusColor(p) === '#EF4444').toBe(inDanger)
    expect(getStatusClass(p) === 'text-status-danger').toBe(inDanger)
    expect(getStatusDotClass(p) === 'bg-status-danger').toBe(inDanger)
  })

  it.each(boundaries)('agrees on the warning band at %i%%', (p) => {
    const inWarning = p >= 70 && p < 90
    expect(getStatusColor(p) === '#F59E0B').toBe(inWarning)
    expect(getStatusClass(p) === 'text-status-warning').toBe(inWarning)
    expect(getStatusDotClass(p) === 'bg-status-warning').toBe(inWarning)
  })
})
