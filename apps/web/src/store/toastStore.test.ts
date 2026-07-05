import { describe, it, expect, beforeEach } from 'vitest'
import { useToastStore } from './toastStore'

// toastStore 是通知系统的唯一来源。关键不变量：
// - addToast 返回的 id 必须可定位到刚加入的 toast
// - removeToast 必须按 id 精确删除，且对未知 id 是安全的 no-op
describe('store/toastStore — 增删幂等性', () => {
  beforeEach(() => {
    useToastStore.setState({ toasts: [] })
  })

  it('初始无 toast', () => {
    expect(useToastStore.getState().toasts).toHaveLength(0)
  })

  it('addToast 返回 id 并追加 toast（保留 message/type）', () => {
    const id = useToastStore.getState().addToast('余额低于阈值', 'error')
    expect(id).toBeTruthy()
    expect(id.startsWith('toast-')).toBe(true)
    const list = useToastStore.getState().toasts
    expect(list).toHaveLength(1)
    expect(list[0].id).toBe(id)
    expect(list[0].message).toBe('余额低于阈值')
    expect(list[0].type).toBe('error')
  })

  it('连续两次 addToast 产生不同 id 与两条记录', () => {
    const id1 = useToastStore.getState().addToast('a', 'info')
    const id2 = useToastStore.getState().addToast('b', 'success')
    expect(id1).not.toBe(id2)
    expect(useToastStore.getState().toasts).toHaveLength(2)
  })

  it('removeToast 按 id 精确删除，不影响其他 toast', () => {
    const id1 = useToastStore.getState().addToast('a', 'info')
    const id2 = useToastStore.getState().addToast('b', 'success')
    useToastStore.getState().removeToast(id1)
    const remaining = useToastStore.getState().toasts
    expect(remaining).toHaveLength(1)
    expect(remaining[0].id).toBe(id2)
  })

  it('removeToast 对未知 id 是安全的 no-op', () => {
    useToastStore.getState().addToast('a', 'info')
    useToastStore.getState().removeToast('toast-does-not-exist')
    expect(useToastStore.getState().toasts).toHaveLength(1)
  })
})
