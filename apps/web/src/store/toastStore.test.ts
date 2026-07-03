import { beforeEach, describe, expect, it } from 'vitest';
import { useToastStore } from './toastStore';

// The store is a singleton, so we clear the toast list between tests to keep
// them isolated and deterministic.

function reset() {
  useToastStore.setState({ toasts: [] });
}

describe('useToastStore.addToast', () => {
  beforeEach(reset);

  it('appends a toast and returns its id; the id matches the stored toast', () => {
    const id = useToastStore.getState().addToast('hello', 'info');
    expect(id).toBeTruthy();
    const { toasts } = useToastStore.getState();
    expect(toasts).toHaveLength(1);
    expect(toasts[0].id).toBe(id);
    expect(toasts[0].message).toBe('hello');
    expect(toasts[0].type).toBe('info');
  });

  it('generates a distinct id for each toast even when called in quick succession', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 5; i++) {
      ids.add(useToastStore.getState().addToast(`msg ${i}`, 'success'));
    }
    expect(ids.size).toBe(5);
    expect(useToastStore.getState().toasts).toHaveLength(5);
  });

  it('preserves insertion order across multiple toasts', () => {
    useToastStore.getState().addToast('first', 'info');
    useToastStore.getState().addToast('second', 'error');
    useToastStore.getState().addToast('third', 'success');
    const { toasts } = useToastStore.getState();
    expect(toasts.map((t) => t.message)).toEqual(['first', 'second', 'third']);
  });

  it('accepts all three declared toast types', () => {
    useToastStore.getState().addToast('a', 'success');
    useToastStore.getState().addToast('b', 'error');
    useToastStore.getState().addToast('c', 'info');
    const types = useToastStore.getState().toasts.map((t) => t.type);
    expect(types).toEqual(['success', 'error', 'info']);
  });
});

describe('useToastStore.removeToast', () => {
  beforeEach(reset);

  it('removes only the toast with the matching id', () => {
    const id1 = useToastStore.getState().addToast('keep me', 'info');
    const id2 = useToastStore.getState().addToast('remove me', 'error');
    useToastStore.getState().removeToast(id2);

    const { toasts } = useToastStore.getState();
    expect(toasts).toHaveLength(1);
    expect(toasts[0].id).toBe(id1);
    expect(toasts[0].message).toBe('keep me');
  });

  it('is a no-op for an unknown id (does not throw, does not remove others)', () => {
    useToastStore.getState().addToast('stay', 'info');
    expect(() => useToastStore.getState().removeToast('does-not-exist')).not.toThrow();
    expect(useToastStore.getState().toasts).toHaveLength(1);
  });

  it('removing the same id twice leaves the list unchanged after the first call', () => {
    const id = useToastStore.getState().addToast('once', 'info');
    useToastStore.getState().removeToast(id);
    useToastStore.getState().removeToast(id);
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });
});
