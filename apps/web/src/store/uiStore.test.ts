import { describe, it, expect, beforeEach } from 'vitest'
import { useUIStore } from './uiStore'

// uiStore 是全局导航状态。其关键不变量是：面板与选中项必须耦合变更
// （进入 detail 必须同时设置 selectedProviderId；返回 overview 必须同时清空）。
// 一旦某个动作漏改其中一个字段，会导致“面板切换但详情空白”等回归。
describe('store/uiStore — 导航耦合不变量', () => {
  beforeEach(() => {
    // Zustand store 是模块级单例，每个用例前重置以保证隔离
    useUIStore.setState({
      activePanel: 'overview',
      selectedProviderId: null,
      selectedTimeRange: 'today',
      isAddProviderModalOpen: false,
      isSettingsOpen: false,
    })
  })

  it('初始状态为 overview、无选中 provider', () => {
    const s = useUIStore.getState()
    expect(s.activePanel).toBe('overview')
    expect(s.selectedProviderId).toBeNull()
    expect(s.selectedTimeRange).toBe('today')
    expect(s.isAddProviderModalOpen).toBe(false)
    expect(s.isSettingsOpen).toBe(false)
  })

  it('navigateToDetail 同时设置面板与选中项', () => {
    useUIStore.getState().navigateToDetail('openai')
    const s = useUIStore.getState()
    expect(s.activePanel).toBe('detail')
    expect(s.selectedProviderId).toBe('openai')
  })

  it('navigateToOverview 同时回到 overview 并清空选中项', () => {
    useUIStore.getState().navigateToDetail('anthropic')
    useUIStore.getState().navigateToOverview()
    const s = useUIStore.getState()
    expect(s.activePanel).toBe('overview')
    expect(s.selectedProviderId).toBeNull()
  })

  it('openSettings 同时打开设置面板并切换 activePanel', () => {
    useUIStore.getState().openSettings()
    const s = useUIStore.getState()
    expect(s.isSettingsOpen).toBe(true)
    expect(s.activePanel).toBe('settings')
  })

  it('closeSettings 同时关闭设置并回到 overview', () => {
    useUIStore.getState().openSettings()
    useUIStore.getState().closeSettings()
    const s = useUIStore.getState()
    expect(s.isSettingsOpen).toBe(false)
    expect(s.activePanel).toBe('overview')
  })

  it('openAddProviderModal / closeAddProviderModal 仅切换 modal 标志', () => {
    useUIStore.getState().openAddProviderModal()
    expect(useUIStore.getState().isAddProviderModalOpen).toBe(true)
    useUIStore.getState().closeAddProviderModal()
    expect(useUIStore.getState().isAddProviderModalOpen).toBe(false)
  })

  it('selectProvider / setTimeRange 只动各自字段', () => {
    useUIStore.getState().selectProvider('deepseek')
    useUIStore.getState().setTimeRange('month')
    const s = useUIStore.getState()
    expect(s.selectedProviderId).toBe('deepseek')
    expect(s.selectedTimeRange).toBe('month')
    // 不应误改面板
    expect(s.activePanel).toBe('overview')
  })
})
