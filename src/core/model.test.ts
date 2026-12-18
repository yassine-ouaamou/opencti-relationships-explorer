import { describe, expect, it } from 'vitest';
import { createModel } from './model';
import type { Schema } from './schema';

// A tiny schema so each rule is easy to read.
const tiny: Schema = {
  source: { repo: 'x', commit: 'abc1234' },
  types: [
    { name: 'Malware', kind: 'entity', parents: [], container: false },
    { name: 'Tool', kind: 'entity', parents: [], container: false },
    { name: 'Narrative', kind: 'entity', parents: [], container: false },
    { name: 'Report', kind: 'entity', parents: ['Container'], container: true },
    { name: 'Domain-Name', kind: 'observable', parents: [], container: false },
    { name: 'IPv4-Addr', kind: 'observable', parents: [], container: false },
  ],
  relationships: [
    { from: 'Malware', rel: 'uses', to: 'Tool', origin: 'built-in' },
    { from: 'Tool', rel: 'uses', to: 'Malware', origin: 'built-in' },
    { from: 'Malware', rel: 'communicates-with', to: 'IPv4-Addr', origin: 'built-in' },
    { from: 'Narrative', rel: 'subnarrative-of', to: 'Narrative', origin: 'new' },
  ],
  refs: [{ from: 'Domain-Name', ref: 'obs_resolves-to', to: 'IPv4-Addr', label: 'Resolves to', stixName: 'resolves_to_refs' }],
  genericRels: ['related-to', 'revoked-by'],
  containerRef: { ref: 'object', label: 'Contains', stixName: 'object_refs', containers: ['Report'] },
};
const m = createModel(tiny);

describe('neighbors', () => {
  it('groups links per other type with direction', () => {
    expect(m.neighbors('Malware')).toEqual([
      { type: 'IPv4-Addr', out: [expect.objectContaining({ name: 'communicates-with' })], in: [] },
      { type: 'Tool', out: [expect.objectContaining({ name: 'uses' })], in: [expect.objectContaining({ name: 'uses' })] },
    ]);
  });

  it('includes nested references between observables', () => {
    const n = m.neighbors('IPv4-Addr').find((x) => x.type === 'Domain-Name')!;
    expect(n.in).toEqual([expect.objectContaining({ kind: 'ref', label: 'Resolves to' })]);
    expect(n.out).toEqual([]);
  });

  it('hides generic links by default and adds them on request', () => {
    expect(m.neighbors('Malware').map((n) => n.type)).not.toContain('Narrative');
    const withGeneric = m.neighbors('Malware', { includeGeneric: true });
    expect(withGeneric.map((n) => n.type)).toEqual(['Domain-Name', 'IPv4-Addr', 'Narrative', 'Report', 'Tool']);
    const tool = withGeneric.find((n) => n.type === 'Tool')!;
    expect(tool.out.map((l) => l.name)).toEqual(['uses', 'related-to', 'revoked-by']);
  });

  it('returns nothing for an unknown type', () => {
    expect(m.neighbors('Nope', { includeGeneric: true })).toEqual([]);
  });
});

describe('selfLinks', () => {
  it('finds links from a type to itself and keeps them out of neighbors', () => {
    expect(m.selfLinks('Narrative')).toEqual([expect.objectContaining({ name: 'subnarrative-of' })]);
    expect(m.neighbors('Narrative')).toEqual([]);
    expect(m.selfLinks('Malware')).toEqual([]);
  });
});

describe('touching', () => {
  it('says who touches a type by any relationship, with direction', () => {
    expect(m.touching('Malware')).toEqual([
      { type: 'IPv4-Addr', direction: 'out', names: ['communicates-with'] },
      { type: 'Tool', direction: 'both', names: ['uses'] },
    ]);
    expect(m.touching('IPv4-Addr')).toEqual([
      { type: 'Domain-Name', direction: 'in', names: ['Resolves to'] },
      { type: 'Malware', direction: 'in', names: ['communicates-with'] },
    ]);
  });
});

describe('linkTypes', () => {
  it('lists link names with the types on the other side', () => {
    expect(m.linkTypes('Malware', 'out')).toEqual([
      expect.objectContaining({ name: 'communicates-with', types: ['IPv4-Addr'] }),
      expect.objectContaining({ name: 'uses', types: ['Tool'] }),
    ]);
    expect(m.linkTypes('Tool', 'in')).toEqual([expect.objectContaining({ name: 'uses', types: ['Malware'] })]);
  });
});

describe('explain', () => {
  it('describes a relationship with its pairs and origin counts', () => {
    expect(m.explain('uses')).toEqual({ name: 'uses', kind: 'relationship', labels: ['uses'], pairs: [{ from: 'Malware', to: 'Tool' }, { from: 'Tool', to: 'Malware' }], origins: { stix: 2, openCti: 0 } });
    expect(m.explain('subnarrative-of')!.origins).toEqual({ stix: 0, openCti: 1 });
  });

  it('describes a nested reference and a generic link', () => {
    expect(m.explain('obs_resolves-to')).toMatchObject({ kind: 'ref', labels: ['Resolves to'] });
    expect(m.explain('related-to')).toMatchObject({ kind: 'generic', pairs: [] });
  });

  it('returns nothing for an unknown link', () => {
    expect(m.explain('nope')).toBeUndefined();
  });
});

describe('pairsOf and containers', () => {
  it('lists the type pairs a link is allowed between', () => {
    expect(m.pairsOf('uses')).toEqual([{ from: 'Malware', to: 'Tool' }, { from: 'Tool', to: 'Malware' }]);
    expect(m.pairsOf('unknown')).toEqual([]);
  });

  it('knows which containers can hold a type', () => {
    expect(m.containersFor('Malware')).toEqual(['Report']);
    expect(m.containersFor('Nope')).toEqual([]);
    expect(m.isContainer('Report')).toBe(true);
    expect(m.isContainer('Malware')).toBe(false);
  });
});

describe('search', () => {
  it('matches names ignoring case, and returns everything for an empty query', () => {
    expect(m.search('addr').map((t) => t.name)).toEqual(['IPv4-Addr']);
    expect(m.search('  ')).toHaveLength(6);
  });
});
