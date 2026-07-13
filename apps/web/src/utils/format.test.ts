import { describe, it, expect } from 'vitest'
import {
  formatCurrency,
  formatNumber,
  formatPercentage,
  timeRangeLabel,
} from './format'

// formatCurrency / formatNumber partition their output on the 1_000 and
// 1_000_000 boundaries with division + toFixed rounding. A flipped `>=` vs `>`
// or a wrong divisor silently corrupts every balance/usage figure the user
// sees. The boundary values below lock that contract.
//
// formatDate is intentionally NOT covered here: it relies on
// Date#toLocaleDateString('zh-CN', ...) which is locale/timezone dependent and
// would make the suite non-deterministic (violates the isolation requirement).

describe('formatCurrency', () => {
  it('formats plain value below 1000 with 2 decimals', () => {
    expect(formatCurrency(999.5)).toBe('999.50 USD')
    expect(formatCurrency(0)).toBe('0.00 USD')
  })

  it('switches to K suffix at exactly 1000 (lower K bound)', () => {
    expect(formatCurrency(1000)).toBe('1.00K USD')
  })

  it('formats values inside the K band', () => {
    expect(formatCurrency(1500)).toBe('1.50K USD')
  })

  it('switches to M suffix at exactly 1000000 (lower M bound)', () => {
    expect(formatCurrency(1000000)).toBe('1.00M USD')
  })

  it('formats values inside the M band', () => {
    expect(formatCurrency(1500000)).toBe('1.50M USD')
  })

  it('honours a custom currency code', () => {
    expect(formatCurrency(2000, 'CNY')).toBe('2.00K CNY')
    expect(formatCurrency(0, 'CNY')).toBe('0.00 CNY')
  })

  it('uses the default currency when none is given', () => {
    expect(formatCurrency(2500)).toBe('2.50K USD')
  })
})

describe('formatNumber', () => {
  it('returns the raw string below 1000', () => {
    expect(formatNumber(999)).toBe('999')
    expect(formatNumber(0)).toBe('0')
  })

  it('switches to K suffix at exactly 1000', () => {
    expect(formatNumber(1000)).toBe('1.0K')
  })

  it('switches to M suffix at exactly 1000000', () => {
    expect(formatNumber(1000000)).toBe('1.0M')
  })

  it('formats values inside the M band with one decimal', () => {
    expect(formatNumber(1234567)).toBe('1.2M')
  })
})

describe('formatPercentage', () => {
  it('formats with one decimal and a percent sign', () => {
    expect(formatPercentage(50)).toBe('50.0%')
    expect(formatPercentage(0)).toBe('0.0%')
    expect(formatPercentage(100)).toBe('100.0%')
  })

  it('rounds to one decimal place', () => {
    expect(formatPercentage(33.333)).toBe('33.3%')
    expect(formatPercentage(12.25)).toBe('12.3%')
  })
})

describe('timeRangeLabel', () => {
  it('maps known ranges to their Chinese labels', () => {
    expect(timeRangeLabel('recent')).toBe('近期')
    expect(timeRangeLabel('today')).toBe('今日')
    expect(timeRangeLabel('week')).toBe('本周')
    expect(timeRangeLabel('month')).toBe('本月')
  })

  it('falls back to the raw input for unknown ranges', () => {
    expect(timeRangeLabel('quarter')).toBe('quarter')
    expect(timeRangeLabel('')).toBe('')
  })
})
