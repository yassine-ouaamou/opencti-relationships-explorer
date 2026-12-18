import { describe, expect, it } from 'vitest';
import { createModel } from './model';
import type { Schema } from './schema';
import { resolveUseCase, type UseCaseDef } from './usecase';

const t = (name: string, kind: 'entity' | 'observable' = 'entity') => ({ name, kind, parents: [], container: false });
const schema: Schema = {
  source: { repo: 'x', commit: 'abc1234' },
  types: [t('Campaign'), t('Threat-Actor-Group'), t('Threat-Actor-Individual'), t('Channel'), t('Narrative'), t('Url', 'observable')],
  relationships: [
    { from: 'Campaign', rel: 'attributed-to', to: 'Threat-Actor-Group', origin: 'built-in' },
    { from: 'Channel', rel: 'publishes', to: 'Url', origin: 'new' },
    { from: 'Narrative', rel: 'subnarrative-of', to: 'Narrative', origin: 'new' },
  ],
  refs: [], genericRels: ['related-to'],
  containerRef: { ref: 'object', label: 'Contains', stixName: 'object_refs', containers: [] },
};
const model = createModel(schema);
const group = (x: string) => (['Campaign', 'Threat-Actor-Group', 'Threat-Actor-Individual'].includes(x) ? 'threats' : x === 'Url' ? 'observations' : 'arsenal');

const def: UseCaseDef = {
  id: 'x', name: 'X', description: 'd',
  nodes: [
    { type: 'Campaign', c: 0, r: 0 }, { type: 'Threat-Actor-Group', c: 1, r: 0 }, { type: 'Threat-Actor-Individual', c: 1, r: 1 },
    { type: 'Channel', c: 0, r: 0 }, { type: 'Url', c: 0, r: 0 },
  ],
  sets: { actors: ['Threat-Actor-Group', 'Threat-Actor-Individual'] },
  links: [],
};
const run = (links: UseCaseDef['links'], d: UseCaseDef = def) => resolveUseCase({ ...d, links }, model, group);

describe('resolveUseCase', () => {
  it('marks a link found when the schema has it', () => {
    const r = run([{ from: 'Channel', rel: 'publishes', to: 'Url' }]);
    expect(r.edges).toEqual([{ from: 'Channel', to: 'Url', rels: ['publishes'], found: true, groupLevel: false }]);
    expect(r.checks).toEqual([{ text: 'Channel publishes Url', found: true }]);
  });

  it('keeps a link that is not in the schema, marked to check', () => {
    const r = run([{ from: 'Channel', rel: 'targets', to: 'Url' }]);
    expect(r.edges[0]).toMatchObject({ found: false });
    expect(r.checks[0]!.found).toBe(false);
  });

  it('expands a set and draws only the pairs that exist, keeping sub-types separate', () => {
    const r = run([{ from: 'Campaign', rel: 'attributed-to', to: 'set:actors' }]);
    expect(r.edges.map((e) => e.to)).toEqual(['Threat-Actor-Group']);
    expect(r.checks[0]!.found).toBe(true);
    expect(r.errors).toEqual([]);
  });

  it('draws a group-level link between two boxes', () => {
    const r = run([{ from: '@threats', rel: 'publishes', to: '@observations' }]);
    expect(r.edges[0]).toMatchObject({ from: '@threats', to: '@observations', groupLevel: true, found: false });
    const ok = run([{ from: '@arsenal', rel: 'publishes', to: '@observations' }]);
    expect(ok.edges[0]).toMatchObject({ groupLevel: true, found: true });
  });

  it('handles a type linked to itself', () => {
    const r = run([{ from: 'Narrative', rel: 'subnarrative-of', to: 'Narrative' }], { ...def, nodes: [...def.nodes, { type: 'Narrative', c: 1, r: 0 }] });
    expect(r.edges[0]).toMatchObject({ from: 'Narrative', to: 'Narrative', found: true });
  });

  it('merges several relationships between the same two types into one edge', () => {
    const d = { ...def };
    const r = run([{ from: 'Channel', rel: 'publishes', to: 'Url' }, { from: 'Channel', rel: 'uses', to: 'Url' }], d);
    expect(r.edges).toHaveLength(1);
    expect(r.edges[0]!.rels).toEqual(['publishes', 'uses']);
    expect(r.edges[0]!.found).toBe(false);
  });

  it('reports mistakes in the file itself', () => {
    const r = run([{ from: 'Nope', rel: 'uses', to: 'Url' }, { from: '@zzz', rel: 'uses', to: 'Url' }, { from: 'set:none', rel: 'uses', to: 'Url' }]);
    expect(r.errors.join('\n')).toContain('Nope');
    expect(r.errors.join('\n')).toContain('@zzz');
    expect(r.errors.join('\n')).toContain('set:none');
  });

  it('reports unknown types and shared places', () => {
    const r = resolveUseCase({ ...def, nodes: [{ type: 'Ghost', c: 0, r: 0 }, { type: 'Campaign', c: 0, r: 0 }, { type: 'Threat-Actor-Group', c: 0, r: 0 }], links: [] }, model, group);
    expect(r.errors.join('\n')).toContain('Unknown type: Ghost');
    expect(r.errors.join('\n')).toContain('share a place');
  });
});
