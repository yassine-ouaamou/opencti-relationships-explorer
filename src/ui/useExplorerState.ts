import { useCallback, useEffect, useRef, useState } from 'react';
import { parseState, toSearch, type ExplorerState } from './urlState';

/** Explorer state kept in the URL query. Changing the selected type adds a history entry. */
export function useExplorerState(knownTypes: string[]) {
  const [state, setState] = useState<ExplorerState>(() => parseState(window.location.search, knownTypes));
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => {
    const onPop = () => setState(parseState(window.location.search, knownTypes));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [knownTypes]);

  const update = useCallback((patch: Partial<ExplorerState>) => {
    const prev = ref.current;
    const next = { ...prev, ...patch };
    // A new type resets the explained link: it belonged to the previous type.
    if (patch.type !== undefined && patch.type !== prev.type && patch.link === undefined) next.link = '';
    // A new centre leaves path mode, unless the same change sets a path.
    if (patch.type !== undefined && patch.type !== prev.type && patch.path === undefined) next.path = [];
    const url = window.location.pathname + toSearch(next) + window.location.hash;
    if (next.type !== prev.type || next.path.join() !== prev.path.join() || next.view !== prev.view || next.uc !== prev.uc) window.history.pushState(null, '', url);
    else window.history.replaceState(null, '', url);
    ref.current = next;
    setState(next);
  }, []);

  return [state, update] as const;
}
