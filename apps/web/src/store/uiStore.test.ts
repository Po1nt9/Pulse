import { beforeEach, describe, expect, it } from 'vitest';
import { useUIStore } from './uiStore';

// The non-trivial behaviour in this store is the *compound* transitions:
// navigateToDetail/navigateToOverview/openSettings/closeSettings each mutate
// two fields at once. A regression that forgets one half (e.g. returning to
// overview but leaving a stale selectedProviderId) would silently mis-render
// the detail panel. We reset the singleton between tests so they stay isolated.

const INITIAL_STATE = {
  activePanel: 'overview' as const,
  selectedProviderId: null,
  selectedTimeRange: 'today' as const,
  isAddProviderModalOpen: false,
  isSettingsOpen: false,
};

function reset() {
  useUIStore.setState(INITIAL_STATE);
}

describe('useUIStore initial state', () => {
  beforeEach(reset);

  it('starts on the overview panel with no provider selected and today range', () => {
    const s = useUIStore.getState();
    expect(s.activePanel).toBe('overview');
    expect(s.selectedProviderId).toBeNull();
    expect(s.selectedTimeRange).toBe('today');
    expect(s.isAddProviderModalOpen).toBe(false);
    expect(s.isSettingsOpen).toBe(false);
  });
});

describe('navigateToDetail / navigateToOverview', () => {
  beforeEach(reset);

  it('navigateToDetail sets both the active panel and the selected provider', () => {
    useUIStore.getState().navigateToDetail('openai');
    const s = useUIStore.getState();
    expect(s.activePanel).toBe('detail');
    expect(s.selectedProviderId).toBe('openai');
  });

  it('navigateToOverview clears BOTH the panel and the selected provider', () => {
    useUIStore.getState().navigateToDetail('anthropic');
    useUIStore.getState().navigateToOverview();
    const s = useUIStore.getState();
    expect(s.activePanel).toBe('overview');
    // The selected provider must be cleared, otherwise the detail panel would
    // still render stale data after the user navigated back.
    expect(s.selectedProviderId).toBeNull();
  });

  it('navigateToDetail replaces a previously selected provider', () => {
    useUIStore.getState().navigateToDetail('openai');
    useUIStore.getState().navigateToDetail('deepseek');
    expect(useUIStore.getState().selectedProviderId).toBe('deepseek');
  });
});

describe('openSettings / closeSettings', () => {
  beforeEach(reset);

  it('openSettings opens the settings modal AND switches the panel', () => {
    useUIStore.getState().openSettings();
    const s = useUIStore.getState();
    expect(s.isSettingsOpen).toBe(true);
    expect(s.activePanel).toBe('settings');
  });

  it('closeSettings closes the modal AND returns to the overview panel', () => {
    useUIStore.getState().openSettings();
    useUIStore.getState().closeSettings();
    const s = useUIStore.getState();
    expect(s.isSettingsOpen).toBe(false);
    expect(s.activePanel).toBe('overview');
  });

  it('opening settings does not disturb the selected provider', () => {
    useUIStore.getState().navigateToDetail('openai');
    useUIStore.getState().openSettings();
    expect(useUIStore.getState().selectedProviderId).toBe('openai');
  });
});

describe('add-provider modal', () => {
  beforeEach(reset);

  it('openAddProviderModal / closeAddProviderModal toggle only the modal flag', () => {
    useUIStore.getState().openAddProviderModal();
    expect(useUIStore.getState().isAddProviderModalOpen).toBe(true);

    useUIStore.getState().closeAddProviderModal();
    expect(useUIStore.getState().isAddProviderModalOpen).toBe(false);
  });

  it('opening the add-provider modal does not switch the active panel', () => {
    useUIStore.getState().navigateToDetail('openai');
    useUIStore.getState().openAddProviderModal();
    expect(useUIStore.getState().activePanel).toBe('detail');
  });
});

describe('simple setters', () => {
  beforeEach(reset);

  it('setActivePanel updates only activePanel', () => {
    useUIStore.getState().setActivePanel('settings');
    expect(useUIStore.getState().activePanel).toBe('settings');
    expect(useUIStore.getState().selectedProviderId).toBeNull();
  });

  it('selectProvider updates only selectedProviderId', () => {
    useUIStore.getState().selectProvider('openrouter');
    expect(useUIStore.getState().selectedProviderId).toBe('openrouter');
    expect(useUIStore.getState().activePanel).toBe('overview');
  });

  it('setTimeRange updates only selectedTimeRange', () => {
    useUIStore.getState().setTimeRange('week');
    expect(useUIStore.getState().selectedTimeRange).toBe('week');
  });

  it('selectProvider accepts null to clear the selection', () => {
    useUIStore.getState().selectProvider('openai');
    useUIStore.getState().selectProvider(null);
    expect(useUIStore.getState().selectedProviderId).toBeNull();
  });
});
