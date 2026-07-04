import { describe, it, expect, beforeEach } from 'vitest';
import { useUIStore } from './uiStore';

// Zustand stores are module-level singletons; reset state before each test so
// every test is isolated and order-independent.
beforeEach(() => {
  useUIStore.setState({
    activePanel: 'overview',
    selectedProviderId: null,
    selectedTimeRange: 'today',
    isAddProviderModalOpen: false,
    isSettingsOpen: false,
  });
});

describe('initial state', () => {
  it('starts on the overview panel with no provider selected', () => {
    const s = useUIStore.getState();
    expect(s.activePanel).toBe('overview');
    expect(s.selectedProviderId).toBeNull();
    expect(s.selectedTimeRange).toBe('today');
    expect(s.isAddProviderModalOpen).toBe(false);
    expect(s.isSettingsOpen).toBe(false);
  });
});

describe('simple setters', () => {
  it('setActivePanel switches the active panel', () => {
    useUIStore.getState().setActivePanel('detail');
    expect(useUIStore.getState().activePanel).toBe('detail');
  });

  it('selectProvider stores the provider id (and null clears it)', () => {
    useUIStore.getState().selectProvider('openai');
    expect(useUIStore.getState().selectedProviderId).toBe('openai');
    useUIStore.getState().selectProvider(null);
    expect(useUIStore.getState().selectedProviderId).toBeNull();
  });

  it('setTimeRange updates the selected time range', () => {
    useUIStore.getState().setTimeRange('week');
    expect(useUIStore.getState().selectedTimeRange).toBe('week');
  });
});

describe('add-provider modal', () => {
  it('openAddProviderModal / closeAddProviderModal toggle only the modal flag', () => {
    const { openAddProviderModal, closeAddProviderModal } = useUIStore.getState();
    openAddProviderModal();
    expect(useUIStore.getState().isAddProviderModalOpen).toBe(true);
    // Must not stomp on the active panel.
    expect(useUIStore.getState().activePanel).toBe('overview');
    closeAddProviderModal();
    expect(useUIStore.getState().isAddProviderModalOpen).toBe(false);
  });
});

describe('settings open/close coupling', () => {
  it('openSettings sets both the flag and the active panel atomically', () => {
    useUIStore.getState().openSettings();
    const s = useUIStore.getState();
    expect(s.isSettingsOpen).toBe(true);
    expect(s.activePanel).toBe('settings');
  });

  it('closeSettings clears the flag and returns to the overview panel', () => {
    useUIStore.getState().openSettings();
    useUIStore.getState().closeSettings();
    const s = useUIStore.getState();
    expect(s.isSettingsOpen).toBe(false);
    expect(s.activePanel).toBe('overview');
  });
});

describe('navigation transitions', () => {
  it('navigateToDetail sets the panel and the selected provider together', () => {
    useUIStore.getState().navigateToDetail('anthropic');
    const s = useUIStore.getState();
    expect(s.activePanel).toBe('detail');
    expect(s.selectedProviderId).toBe('anthropic');
  });

  it('navigateToOverview resets both panel and selection (no stale provider)', () => {
    useUIStore.getState().navigateToDetail('anthropic');
    useUIStore.getState().navigateToOverview();
    const s = useUIStore.getState();
    expect(s.activePanel).toBe('overview');
    // Critical: a stale selectedProviderId would make the detail panel show
    // data for a provider the user navigated away from.
    expect(s.selectedProviderId).toBeNull();
  });

  it('re-navigating to a different provider updates the selection', () => {
    useUIStore.getState().navigateToDetail('openai');
    useUIStore.getState().navigateToDetail('deepseek');
    expect(useUIStore.getState().selectedProviderId).toBe('deepseek');
  });
});
