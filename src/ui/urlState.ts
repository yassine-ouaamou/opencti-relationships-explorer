// The state that lives in the URL, so a view can be shared as a link.
import { cleanHidden } from './groupFilter';

export type TypeFilter = 'all' | 'entities' | 'observables';

export interface ExplorerState {
  /** Selected type (centre of the star). */
  type: string;
  /** Search text in the type list. */
  q: string;
  filter: TypeFilter;
  /** Link the details panel explains, if any. */
  link: string;
  /** Which page: the type explorer or a use-case view. */
  view: 'explore' | 'usecases';
  /** Use case shown in the use-case view. */
  uc: string;
  /** Groups switched off in the legend of the Explore graph, e.g. `hide=threats,arsenal`. */
  hide: string[];
  /** Two types whose shortest paths are shown, e.g. `path=Domain-Name,Threat-Actor-Group`. Empty when off. */
  path: string[];
}

export const DEFAULT_TYPE = 'Malware';

export const defaultState = (): ExplorerState => ({ type: DEFAULT_TYPE, q: '', filter: 'all', link: '', view: 'explore', uc: 'fimi', hide: [], path: [] });

/** `A,B` with two different known types, else nothing. */
function pathFrom(raw: string | null, known: string[]): string[] {
  const [a, b, ...rest] = (raw ?? '').split(',');
  return a && b && !rest.length && a !== b && known.includes(a) && known.includes(b) ? [a, b] : [];
}

/** Reads a query string. Unknown or invalid values fall back to defaults. */
export function parseState(search: string, knownTypes: string[]): ExplorerState {
  const p = new URLSearchParams(search);
  const base = defaultState();
  const type = p.get('type') ?? '';
  const filter = p.get('filter');
  return {
    type: knownTypes.includes(type) ? type : knownTypes.includes(base.type) ? base.type : (knownTypes[0] ?? base.type),
    q: p.get('q') ?? '',
    filter: filter === 'entities' || filter === 'observables' ? filter : 'all',
    link: p.get('link') ?? '',
    view: p.get('view') === 'usecases' ? 'usecases' : 'explore',
    uc: p.get('uc') || base.uc,
    hide: cleanHidden((p.get('hide') ?? '').split(',')),
    path: pathFrom(p.get('path'), knownTypes),
  };
}

/** Writes a query string. Values equal to the default are left out. */
export function toSearch(state: ExplorerState): string {
  const base = defaultState();
  const p = new URLSearchParams();
  if (state.type !== base.type) p.set('type', state.type);
  if (state.q) p.set('q', state.q);
  if (state.filter !== 'all') p.set('filter', state.filter);
  if (state.link) p.set('link', state.link);
  if (state.view !== 'explore') p.set('view', state.view);
  if (state.uc !== base.uc) p.set('uc', state.uc);
  if (state.path.length === 2) p.set('path', state.path.join(','));
  if (state.hide.length) p.set('hide', cleanHidden(state.hide).join(','));
  const s = p.toString().replaceAll('%2C', ',');
  return s ? `?${s}` : '';
}
