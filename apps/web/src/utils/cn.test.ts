import { describe, it, expect } from 'vitest';
import { cn } from './cn';

// Unit tests for apps/web/src/utils/cn.ts.
//
// `cn` is a thin wrapper over clsx + tailwind-merge used by GlassPanel and
// other components. The behaviour worth pinning is NOT the passthrough — it
// is that tailwind-merge actually resolves conflicting utility classes so
// the later class wins. If twMerge were ever dropped (or the composition
// order flipped), conflicting classes like `px-2 px-4` would both leak into
// the DOM and the last-wins intent would silently break. These tests guard
// that contract.

describe('cn', () => {
  it('merges plain class strings', () => {
    expect(cn('foo', 'bar')).toBe('foo bar');
  });

  it('deduplicates conflicting Tailwind utilities, last wins', () => {
    // The core contract: twMerge must drop the earlier conflicting class.
    expect(cn('px-2', 'px-4')).toBe('px-4');
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500');
  });

  it('keeps non-conflicting classes alongside merged ones', () => {
    expect(cn('px-2', 'py-2', 'px-4')).toBe('py-2 px-4');
    expect(cn('text-sm', 'font-bold', 'text-lg')).toBe('font-bold text-lg');
  });

  it('filters falsy values (clsx behaviour)', () => {
    expect(cn('a', false, null, undefined, '', 0, 'b')).toBe('a b');
  });

  it('expands object and array inputs (clsx behaviour)', () => {
    expect(cn({ hidden: true, block: false })).toBe('hidden');
    expect(cn(['a', 'b'])).toBe('a b');
    expect(cn(['a', { b: true, c: false }])).toBe('a b');
  });

  it('combines merging with conditional expansion', () => {
    // Realistic component-style usage: conditional classes plus a later
    // override that must win.
    const isActive = true;
    const result = cn('base', isActive && 'text-red-500', 'text-blue-500');
    expect(result).toBe('base text-blue-500');
  });
});
