import { describe, it, expect } from 'vitest'
import {
  formatCurrency,
  formatPercentage,
  formatNumber,
  formatDate,
  timeRangeLabel,
} from './format'

// 金额/数字格式化在卡片、详情面板、图表中广泛复用，阈值分层错位
// 会让用户对账户规模产生误判（如把 1K 误显示为原始数值）。
describe('utils/format — 阈值与默认值', () => {
  describe('formatCurrency', () => {
    it('小于 1000 时保留两位小数并附币种', () => {
      expect(formatCurrency(0)).toBe('0.00 USD')
      expect(formatCurrency(12.345)).toBe('12.35 USD')
      expect(formatCurrency(999.99)).toBe('999.99 USD')
    })

    it('达到 1000 进入 K 档', () => {
      expect(formatCurrency(1000)).toBe('1.00K USD')
      expect(formatCurrency(1500)).toBe('1.50K USD')
      expect(formatCurrency(999999.99)).toBe('1000.00K USD')
    })

    it('达到 1000000 进入 M 档（优先于 K）', () => {
      expect(formatCurrency(1000000)).toBe('1.00M USD')
      expect(formatCurrency(2500000)).toBe('2.50M USD')
    })

    it('默认币种为 USD，可显式传入其他币种', () => {
      expect(formatCurrency(1000, 'CNY')).toBe('1.00K CNY')
      expect(formatCurrency(50, 'EUR')).toBe('50.00 EUR')
    })

    it('负值进入原始数值档（不进入 K/M）', () => {
      expect(formatCurrency(-50)).toBe('-50.00 USD')
      expect(formatCurrency(-1000)).toBe('-1000.00 USD')
    })
  })

  describe('formatPercentage', () => {
    it('保留一位小数并加百分号', () => {
      expect(formatPercentage(0)).toBe('0.0%')
      expect(formatPercentage(50)).toBe('50.0%')
      expect(formatPercentage(100)).toBe('100.0%')
    })

    it('接近 100 的值向上进位到 100.0%', () => {
      // 99.99 经 naive toFixed(1) 进位为 '100.0' —— 这是一个真实的边界行为
      expect(formatPercentage(99.99)).toBe('100.0%')
    })

    it('保留一位小数（截断到一位）', () => {
      expect(formatPercentage(33.34)).toBe('33.3%')
      expect(formatPercentage(33.3)).toBe('33.3%')
    })

    it('反映 toFixed 的 IEEE 754 浮点行为（50.55 → 50.5）', () => {
      // 50.55 在 IEEE 754 中存储为 ~50.5499...，故 naive toFixed(1) 为 '50.5'。
      // 该断言锁定“函数直接使用 toFixed、未做银行家舍入”这一行为；
      // 若未来改为精确四舍五入库，此处会失败并要求刻意评审。
      expect(formatPercentage(50.55)).toBe('50.5%')
    })
  })

  describe('formatNumber', () => {
    it('小于 1000 直接 toString', () => {
      expect(formatNumber(0)).toBe('0')
      expect(formatNumber(999)).toBe('999')
    })

    it('达到 1000 进入 K 档（一位小数）', () => {
      expect(formatNumber(1000)).toBe('1.0K')
      expect(formatNumber(1234)).toBe('1.2K')
    })

    it('达到 1000000 进入 M 档（一位小数）', () => {
      expect(formatNumber(1000000)).toBe('1.0M')
      expect(formatNumber(1500000)).toBe('1.5M')
    })
  })

  describe('formatDate', () => {
    it('对合法日期返回非空字符串（不抛出）', () => {
      const out = formatDate('2026-07-05T08:30:00Z')
      expect(typeof out).toBe('string')
      expect(out.length).toBeGreaterThan(0)
    })
  })

  describe('timeRangeLabel', () => {
    it('已知区间返回中文标签', () => {
      expect(timeRangeLabel('recent')).toBe('近期')
      expect(timeRangeLabel('today')).toBe('今日')
      expect(timeRangeLabel('week')).toBe('本周')
      expect(timeRangeLabel('month')).toBe('本月')
    })

    it('未知区间原样回退（不返回 undefined）', () => {
      // 回退分支保证未来新增区间未及时补标签时不会渲染 undefined
      expect(timeRangeLabel('quarter')).toBe('quarter')
      expect(timeRangeLabel('')).toBe('')
    })
  })
})
