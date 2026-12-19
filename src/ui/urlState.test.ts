import { describe, expect, it } from 'vitest';
import { defaultState, parseState, toSearch } from './urlState';

const known = ['Malware', 'Tool', 'City'];

describe('urlState', () => {
  it('returns defaults for an empty query', () => {
    expect(parseState('', known)).toEqual(defaultState());
  });

  it('reads every field', () => {
    expect(parseState('?type=City&q=ci&filter=entities&link=uses&view=usecases&uc=fimi', known)).toEqual({ type: 'City', q: 'ci', filter: 'entities', link: 'uses', view: 'usecases', uc: 'fimi', hide: [], path: [] });
  });

  it('ignores the old generic parameter', () => {
    expect(parseState('?generic=1', known)).toEqual(parseState('', known));
  });

  it('ignores the old renderer flag', () => {
    expect(parseState('?renderer=flow', known)).toEqual(defaultState());
    expect(toSearch(defaultState())).toBe('');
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
    const s = { type: 'City', q: 'a b&c', filter: 'observables' as const, link: 'obs_resolves-to', view: 'usecases' as const, uc: 'ransomware', hide: ['threats', 'other'], path: [] };
    expect(parseState(toSearch(s), known)).toEqual(s);
  });

  it('reads and writes the hidden groups, ignoring unknown ones', () => {
    expect(parseState('?hide=other,nope,threats', known).hide).toEqual(['threats', 'other']);
    expect(toSearch({ ...defaultState(), hide: ['arsenal', 'threats'] })).toBe('?hide=threats,arsenal');
    expect(toSearch(defaultState())).toBe('');
  });

  it('reads and writes a path of two different known types, and drops anything else', () => {
    expect(parseState('?path=City,Tool', known).path).toEqual(['City', 'Tool']);
    expect(parseState('?path=City', known).path).toEqual([]);
    expect(parseState('?path=City,City', known).path).toEqual([]);
    expect(parseState('?path=City,Nope', known).path).toEqual([]);
    expect(parseState('?path=City,Tool,Malware', known).path).toEqual([]);
    expect(toSearch({ ...defaultState(), path: ['City', 'Tool'] })).toBe('?path=City,Tool');
  });
});
