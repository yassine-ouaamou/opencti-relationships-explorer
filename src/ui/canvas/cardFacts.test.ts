import { describe, expect, it } from 'vitest';
import { createModel } from '../../core/model';
import { schema } from '../../data';
import { cardFacts } from './cardFacts';

const model = createModel(schema);

describe('cardFacts', () => {
  it('names the type, its group and its kind', () => {
    const f = cardFacts(model, 'Malware')!;
    expect(f).toMatchObject({ id: 'Malware', name: 'Malware', group: 'Arsenal', kind: 'Entity' });
  });
  it('says Observable for observables, with display names without dashes', () => {
    const f = cardFacts(model, 'IPv4-Addr')!;
    expect(f.kind).toBe('Observable');
    expect(f.name).toBe('IPv4 Addr');
  });
  it('counts link types the same way the details panel does', () => {
    const f = cardFacts(model, 'Malware')!;
    expect(f.outCount).toBe(model.linkTypes('Malware', 'out').length);
    expect(f.inCount).toBe(model.linkTypes('Malware', 'in').length);
  });
  it('offers at most three distinct main links, the widest first', () => {
    const f = cardFacts(model, 'Malware')!;
    expect(f.topLinks.length).toBeLessThanOrEqual(3);
    expect(new Set(f.topLinks.map((l) => l.name)).size).toBe(f.topLinks.length);
    const widths = f.topLinks.map((l) => Math.max(...[...model.linkTypes('Malware', 'out'), ...model.linkTypes('Malware', 'in')].filter((x) => x.name === l.name).map((x) => x.types.length)));
    expect([...widths].sort((a, b) => b - a)).toEqual(widths);
  });
  it('knows nothing about an unknown type', () => expect(cardFacts(model, 'Nope')).toBeUndefined());
});
