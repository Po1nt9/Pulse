import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { useToastStore } from './toastStore';

// Lock the clock so the Date.now() portion of the generated toast id is
// deterministic; Math.random() is left real but its contribution is asserted
// only structurally (uniqueness, prefix) so tests stay stable.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-06-21T00:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  useToastStore.setState({ toasts: [] });
});

describe('addToast', () => {
  it('appends a toast and returns its id', () => {
    const id = useToastStore.getState().addToast('hello', 'success');
    const toasts = useToastStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0]).toEqual({ id, message: 'hello', type: 'success' });
  });

  it('generates ids prefixed with "toast-"', () => {
    const id = useToastStore.getState().addToast('x', 'info');
    expect(id.startsWith('toast-')).toBe(true);
  });

  it('produces unique ids even when called in the same tick', () => {
    const id1 = useToastStore.getState().addToast('a', 'info');
    const id2 = useToastStore.getState().addToast('b', 'info');
    expect(id1).not.toBe(id2);
  });

  it('preserves insertion order across multiple adds', () => {
    useToastStore.getState().addToast('first', 'success');
    useToastStore.getState().addToast('second', 'error');
    useToastStore.getState().addToast('third', 'info');
    const toasts = useToastStore.getState().toasts;
    expect(toasts.map((t) => t.message)).toEqual(['first', 'second', 'third']);
  });

  it('accepts all three toast types', () => {
    useToastStore.getState().addToast('s', 'success');
    useToastStore.getState().addToast('e', 'error');
    useToastStore.getState().addToast('i', 'info');
    const types = useToastStore.getState().toasts.map((t) => t.type);
    expect(types).toEqual(['success', 'error', 'info']);
  });
});

describe('removeToast', () => {
  it('removes only the toast with the matching id', () => {
    const keep = useToastStore.getState().addToast('keep', 'info');
    const drop = useToastStore.getState().addToast('drop', 'info');
    useToastStore.getState().removeToast(drop);
    const toasts = useToastStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].id).toBe(keep);
  });

  it('is a no-op for an unknown id (does not throw or clear others)', () => {
    useToastStore.getState().addToast('a', 'info');
    expect(() => useToastStore.getState().removeToast('toast-does-not-exist')).not.toThrow();
    expect(useToastStore.getState().toasts).toHaveLength(1);
  });

  it('removing the same id twice leaves the list unchanged', () => {
    const id = useToastStore.getState().addToast('a', 'info');
    useToastStore.getState().removeToast(id);
    useToastStore.getState().removeToast(id);
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });
});
