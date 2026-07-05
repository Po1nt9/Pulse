import { describe, it, expect } from 'vitest'
import { getStatusColor, getStatusClass, getStatusDotClass } from './colors'

// 这些函数在整个 UI 中决定余额健康度的视觉表达（颜色/类名）。
// 错误的阈值分层会直接误导用户对账户状态的判断，因此重点锁定边界。
describe('utils/colors — 状态阈值分层', () => {
  describe('getStatusColor', () => {
    it('危险阈值（>=90）返回红色', () => {
      expect(getStatusColor(90)).toBe('#EF4444')
      expect(getStatusColor(99.9)).toBe('#EF4444')
      expect(getStatusColor(100)).toBe('#EF4444')
    })

    it('警告阈值（>=70 且 <90）返回橙色', () => {
      expect(getStatusColor(70)).toBe('#F59E0B')
      expect(getStatusColor(89.999)).toBe('#F59E0B')
    })

    it('正常区间（<70）返回绿色', () => {
      expect(getStatusColor(0)).toBe('#34c759')
      expect(getStatusColor(69.999)).toBe('#34c759')
    })

    it('边界点恰好为 70 与 90 归入更高严重度', () => {
      // 阈值使用 >=，边界点应向上归属
      expect(getStatusColor(70)).not.toBe('#34c759')
      expect(getStatusColor(90)).not.toBe('#F59E0B')
    })

    it('负值归入正常区间（不会误报为危险）', () => {
      // 异常输入（如解析失败的 -1）不应触发红色警报
      expect(getStatusColor(-1)).toBe('#34c759')
      expect(getStatusColor(-100)).toBe('#34c759')
    })
  })

  describe('getStatusClass / getStatusDotClass 与颜色分层一致', () => {
    // 三个函数共享同一套阈值，必须返回同一严重度的 CSS 类。
    // 若任一函数阈值漂移，会导致“红色文字 + 绿色圆点”这类自相矛盾的 UI。
    const cases: Array<[number, 'danger' | 'warning' | 'ok']> = [
      [95, 'danger'],
      [90, 'danger'],
      [80, 'warning'],
      [70, 'warning'],
      [50, 'ok'],
      [0, 'ok'],
    ]

    for (const [pct, tier] of cases) {
      it(`percentage=${pct} 归入 ${tier} 档（class 与 dot 一致）`, () => {
        const cls = getStatusClass(pct)
        const dot = getStatusDotClass(pct)
        expect(cls).toBe(`text-status-${tier}`)
        expect(dot).toBe(`bg-status-${tier}`)
      })
    }
  })
})
