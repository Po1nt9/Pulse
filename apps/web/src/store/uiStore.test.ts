import { describe, it, expect, beforeEach } from 'vitest';
import { useUIStore } from './uiStore';

// Zustand stores are module-level singletons, so state leaks between tests.
// Capture the factory defaults once and restore them before each test to keep
// every test deterministic and independently runnable.
const initialState = useUIStore.getState();

beforeEach(() => {
  useUIStore.setState(initialState, true);
});

describe('useUIStore — initial state', () => {
  it('exposes the documented defaults', () => {
    const s = useUIStore.getState();
    expect(s.activePanel).toBe('overview');
    expect(s.selectedProviderId).toBeNull();
    expect(s.selectedTimeRange).toBe('today');
    expect(s.isAddProviderModalOpen).toBe(false);
    expect(s.isSettingsOpen).toBe(false);
  });
});

describe('useUIStore — simple setters', () => {
  it('setActivePanel switches the active panel', () => {
    useUIStore.getState().setActivePanel('detail');
    expect(useUIStore.getState().activePanel).toBe('detail');
  });

  it('selectProvider stores and clears the selected provider id', () => {
    useUIStore.getState().selectProvider('openai');
    expect(useUIStore.getState().selectedProviderId).toBe('openai');
    useUIStore.getState().selectProvider(null);
    expect(useUIStore.getState().selectedProviderId).toBeNull();
  });

  it('setTimeRange updates the selected time range', () => {
    useUIStore.getState().setTimeRange('week');
    expect(useUIStore.getState().selectedTimeRange).toBe('week');
  });

  it('openAddProviderModal / closeAddProviderModal toggle the modal flag', () => {
    useUIStore.getState().openAddProviderModal();
    expect(useUIStore.getState().isAddProviderModalOpen).toBe(true);
    useUIStore.getState().closeAddProviderModal();
    expect(useUIStore.getState().isAddProviderModalOpen).toBe(false);
  });
});

describe('useUIStore — navigation transitions', () => {
  it('navigateToDetail sets the panel to detail and selects the provider', () => {
    useUIStore.getState().navigateToDetail('anthropic');
    const s = useUIStore.getState();
    expect(s.activePanel).toBe('detail');
    expect(s.selectedProviderId).toBe('anthropic');
  });

  it('navigateToOverview resets both the panel and the selection', () => {
    // Start from a detail state to prove both fields are reset together.
    useUIStore.getState().navigateToDetail('deepseek');
    useUIStore.getState().navigateToOverview();
    const s = useUIStore.getState();
    expect(s.activePanel).toBe('overview');
    expect(s.selectedProviderId).toBeNull();
  });

  it('openSettings switches the panel to settings and opens the settings overlay', () => {
    // These two mutations are coupled in one action so the settings overlay
    // never appears without its backing panel — pin both halves of the transition.
    useUIStore.getState().navigateToDetail('openai');
    useUIStore.getState().openSettings();
    const s = useUIStore.getState();
    expect(s.isSettingsOpen).toBe(true);
    expect(s.activePanel).toBe('settings');
  });

  it('closeSettings closes the overlay and returns to the overview panel', () => {
    useUIStore.getState().openSettings();
    useUIStore.getState().closeSettings();
    const s = useUIStore.getState();
    expect(s.isSettingsOpen).toBe(false);
    expect(s.activePanel).toBe('overview');
  });

  it('navigateToDetail then closeSettings does not leak the detail selection into the panel state', () => {
    // After closing settings we must land on overview, not back on the
    // previously-navigated detail panel — this is the behaviour the UI relies
    // on for the "settings is a leaf view" mental model.
    useUIStore.getState().navigateToDetail('openrouter');
    useUIStore.getState().openSettings();
    useUIStore.getState().closeSettings();
    expect(useUIStore.getState().activePanel).toBe('overview');
  });
});
