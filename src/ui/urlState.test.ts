import { describe, expect, it } from 'vitest';
import { defaultState, parseState, toSearch } from './urlState';

const known = ['Malware', 'Tool', 'City'];

describe('urlState', () => {
  it('returns defaults for an empty query', () => {
    expect(parseState('', known)).toEqual(defaultState());
  });

  it('reads every field', () => {
    expect(parseState('?type=City&generic=1&q=ci&filter=entities&link=uses&view=usecases&uc=fimi', known)).toEqual({ type: 'City', generic: true, q: 'ci', filter: 'entities', link: 'uses', view: 'usecases', uc: 'fimi' });
  });

  it('ignores an unknown type and an invalid filter', () => {
    const s = parseState('?type=Nope&filter=weird', known);
    expect(s.type).toBe('Malware');
    expect(s.filter).toBe('all');
  });

  it('falls back to the first known type when the default does not exist', () => {
    expect(parseState('?type=Nope', ['Tool']).type).toBe('Tool');
  });

  it('leaves default values out of the link', () => {
    expect(toSearch(defaultState())).toBe('');
    expect(toSearch({ ...defaultState(), type: 'Tool' })).toBe('?type=Tool');
  });

  it('round-trips any state', () => {
    const s = { type: 'City', generic: true, q: 'a b&c', filter: 'observables' as const, link: 'obs_resolves-to', view: 'usecases' as const, uc: 'ransomware' };
    expect(parseState(toSearch(s), known)).toEqual(s);
  });
});
