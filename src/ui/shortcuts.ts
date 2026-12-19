// Keyboard shortcuts for the graph. Pure: tells which action a key press means, or nothing.
export type ShortcutAction = 'fit' | 'search' | 'help' | 'clear';

export interface KeyInfo {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  /** Tag name of the element that has focus, and whether it takes typed text. */
  targetTag?: string;
  editable?: boolean;
}

export const SHORTCUTS: { keys: string; action: ShortcutAction; does: string }[] = [
  { keys: 'F', action: 'fit', does: 'Fit the whole graph in the view' },
  { keys: '/', action: 'search', does: 'Search in the graph' },
  { keys: '?', action: 'help', does: 'Show this list' },
  { keys: 'Esc', action: 'clear', does: 'Clear focus and search' },
];

const FIELDS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/** The action for a key press. Nothing while typing in a field, or with Ctrl, Cmd or Alt held (browser shortcuts). */
export function shortcutFor(e: KeyInfo): ShortcutAction | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  if (e.editable || (e.targetTag && FIELDS.has(e.targetTag.toUpperCase()))) return null;
  switch (e.key) {
    case 'f': case 'F': return 'fit';
    case '/': return 'search';
    case '?': return 'help';
    case 'Escape': return 'clear';
    default: return null;
  }
}

/** Reads what the handler needs from a DOM keyboard event. */
export const keyInfo = (e: KeyboardEvent): KeyInfo => {
  const t = e.target as HTMLElement | null;
  return { key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, targetTag: t?.tagName, editable: !!t?.isContentEditable };
};
