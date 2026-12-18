import { describe, expect, it } from 'vitest';
import { genericDescriptions, refDescriptions, relationshipDescriptions } from './descriptions';
import { schema } from './index';

describe('link descriptions', () => {
  it('describes every relationship type in the schema', () => {
    const missing = [...new Set(schema.relationships.map((r) => r.rel))].filter((n) => !relationshipDescriptions[n]);
    expect(missing).toEqual([]);
  });

  it('describes every nested reference in the schema', () => {
    const missing = [...new Set(schema.refs.map((r) => r.ref))].filter((n) => !refDescriptions[n]);
    expect(missing).toEqual([]);
  });

  it('describes every generic link', () => {
    expect(schema.genericRels.filter((n) => !genericDescriptions[n])).toEqual([]);
  });

  it('has no description for a link that no longer exists', () => {
    const rels = new Set(schema.relationships.map((r) => r.rel));
    const refs = new Set(schema.refs.map((r) => r.ref));
    expect(Object.keys(relationshipDescriptions).filter((n) => !rels.has(n))).toEqual([]);
    expect(Object.keys(refDescriptions).filter((n) => !refs.has(n))).toEqual([]);
  });

  it('writes full sentences', () => {
    [...Object.values(relationshipDescriptions), ...Object.values(refDescriptions), ...Object.values(genericDescriptions)].forEach((d) => {
      expect(d.length).toBeGreaterThan(15);
      expect(d.endsWith('.')).toBe(true);
    });
  });
});
