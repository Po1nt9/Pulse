import { describe, it, expect, beforeEach } from 'vitest';
import { useToastStore } from './toastStore';

// The toast store is a module-level singleton; reset its state before each test
// so toast accumulation between cases cannot affect the assertions.
beforeEach(() => {
  useToastStore.setState({ toasts: [] });
});

describe('useToastStore — addToast', () => {
  it('starts with an empty toast list', () => {
    expect(useToastStore.getState().toasts).toEqual([]);
  });

  it('returns a string id and appends the toast with the provided message and type', () => {
    const id = useToastStore.getState().addToast('saved', 'success');
    expect(typeof id).toBe('string');
    expect(id.startsWith('toast-')).toBe(true);

    const toasts = useToastStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0]).toEqual({ id, message: 'saved', type: 'success' });
  });

  it('supports every declared toast type', () => {
    useToastStore.getState().addToast('ok', 'success');
    useToastStore.getState().addToast('bad', 'error');
    useToastStore.getState().addToast('fyi', 'info');

    const toasts = useToastStore.getState().toasts;
    expect(toasts.map((t) => t.type)).toEqual(['success', 'error', 'info']);
  });

  it('produces unique ids across rapid successive calls', () => {
    // The id is built from Date.now() + Math.random(); in practice collisions
    // are astronomically unlikely, but a regression that dropped either source
    // of entropy (e.g. hardcoding the random suffix) would surface here.
    const ids = new Set<string>();
    for (let i = 0; i < 50; i++) {
      ids.add(useToastStore.getState().addToast(`msg-${i}`, 'info'));
    }
    expect(ids.size).toBe(50);
    expect(useToastStore.getState().toasts).toHaveLength(50);
  });
});

describe('useToastStore — removeToast', () => {
  it('removes only the toast whose id matches', () => {
    const idA = useToastStore.getState().addToast('a', 'success');
    const idB = useToastStore.getState().addToast('b', 'error');
    const idC = useToastStore.getState().addToast('c', 'info');

    useToastStore.getState().removeToast(idB);

    const remaining = useToastStore.getState().toasts;
    expect(remaining.map((t) => t.id)).toEqual([idA, idC]);
    expect(remaining.map((t) => t.message)).toEqual(['a', 'c']);
  });

  it('is a no-op when the id does not exist', () => {
    useToastStore.getState().addToast('keep', 'success');
    useToastStore.getState().removeToast('toast-does-not-exist');
    expect(useToastStore.getState().toasts).toHaveLength(1);
  });

  it('does not throw when removing from an empty store', () => {
    expect(() => useToastStore.getState().removeToast('toast-x')).not.toThrow();
    expect(useToastStore.getState().toasts).toEqual([]);
  });
});
