// The state that lives in the URL, so a view can be shared as a link.
export type TypeFilter = 'all' | 'entities' | 'observables';

export interface ExplorerState {
  /** Selected type (centre of the star). */
  type: string;
  /** Show generic links such as related-to. */
  generic: boolean;
  /** Search text in the type list. */
  q: string;
  filter: TypeFilter;
  /** Link the details panel explains, if any. */
  link: string;
}

export const DEFAULT_TYPE = 'Malware';

export const defaultState = (): ExplorerState => ({ type: DEFAULT_TYPE, generic: false, q: '', filter: 'all', link: '' });

/** Reads a query string. Unknown or invalid values fall back to defaults. */
export function parseState(search: string, knownTypes: string[]): ExplorerState {
  const p = new URLSearchParams(search);
  const base = defaultState();
  const type = p.get('type') ?? '';
  const filter = p.get('filter');
  return {
    type: knownTypes.includes(type) ? type : knownTypes.includes(base.type) ? base.type : (knownTypes[0] ?? base.type),
    generic: p.get('generic') === '1',
    q: p.get('q') ?? '',
    filter: filter === 'entities' || filter === 'observables' ? filter : 'all',
    link: p.get('link') ?? '',
  };
}

/** Writes a query string. Values equal to the default are left out. */
export function toSearch(state: ExplorerState): string {
  const base = defaultState();
  const p = new URLSearchParams();
  if (state.type !== base.type) p.set('type', state.type);
  if (state.generic) p.set('generic', '1');
  if (state.q) p.set('q', state.q);
  if (state.filter !== 'all') p.set('filter', state.filter);
  if (state.link) p.set('link', state.link);
  const s = p.toString();
  return s ? `?${s}` : '';
}
