import { describe, expect, it } from 'vitest';
import { SHORTCUTS, shortcutFor } from './shortcuts';

describe('shortcutFor', () => {
  it('maps the four keys', () => {
    expect(shortcutFor({ key: 'f' })).toBe('fit');
    expect(shortcutFor({ key: 'F' })).toBe('fit');
    expect(shortcutFor({ key: '/' })).toBe('search');
    expect(shortcutFor({ key: '?' })).toBe('help');
    expect(shortcutFor({ key: 'Escape' })).toBe('clear');
  });
  it('ignores other keys', () => expect(shortcutFor({ key: 'x' })).toBeNull());
  it('ignores keys typed in a field', () => {
    for (const targetTag of ['INPUT', 'TEXTAREA', 'SELECT', 'input']) expect(shortcutFor({ key: 'f', targetTag })).toBeNull();
    expect(shortcutFor({ key: '/', editable: true })).toBeNull();
  });
  it('works on buttons and the page', () => {
    expect(shortcutFor({ key: 'f', targetTag: 'BUTTON' })).toBe('fit');
    expect(shortcutFor({ key: 'f', targetTag: 'BODY' })).toBe('fit');
  });
  it('leaves browser shortcuts alone', () => {
    expect(shortcutFor({ key: 'f', ctrlKey: true })).toBeNull();
    expect(shortcutFor({ key: 'f', metaKey: true })).toBeNull();
    expect(shortcutFor({ key: '/', altKey: true })).toBeNull();
  });
  it('lists every action once for the cheat sheet', () => {
    expect(new Set(SHORTCUTS.map((s) => s.action)).size).toBe(SHORTCUTS.length);
    expect(SHORTCUTS.map((s) => s.action).sort()).toEqual(['clear', 'fit', 'help', 'search']);
  });
});
