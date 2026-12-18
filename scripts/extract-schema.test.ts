import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { extract } from './extract-schema';

describe('extract', () => {
  const schema = extract(path.resolve(__dirname, 'fixtures/mini'), 'test-sha');

  it('reads types and kinds from the registrations', () => {
    expect(schema.types.map((t) => [t.name, t.kind])).toEqual([
      ['Alpha', 'entity'], ['Beta', 'entity'], ['Domain-Name', 'observable'], ['IPv4-Addr', 'observable'],
    ]);
  });

  it('reads core relationships and expands wildcard observables', () => {
    expect(schema.relationships).toContainEqual({ from: 'Alpha', rel: 'uses', to: 'Beta', origin: 'built-in' });
    expect(schema.relationships.filter((r) => r.rel === 'related-obs').map((r) => r.to).sort()).toEqual(['Domain-Name', 'IPv4-Addr']);
  });

  it('reads nested refs with their checker', () => {
    expect(schema.refs).toEqual([{ from: 'Domain-Name', ref: 'obs_resolves-to', to: 'IPv4-Addr', label: 'Resolves to', stixName: 'resolves_to_refs' }]);
  });

  it('does not model generic any-to-any links', () => {
    expect(schema).not.toHaveProperty('genericRels');
  });

  it('records the source commit', () => {
    expect(schema.source.commit).toBe('test-sha');
  });
});
