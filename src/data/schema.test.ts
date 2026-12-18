import { describe, expect, it } from 'vitest';
import { schema } from './index';

const kind = new Map(schema.types.map((t) => [t.name, t.kind]));
const key = (...p: string[]) => p.join('|');

describe('schema.json', () => {
  it('records which OpenCTI commit it came from', () => {
    expect(schema.source.repo).toBe('OpenCTI-Platform/opencti');
    expect(schema.source.commit).toMatch(/^[0-9a-f]{7,40}$/);
  });

  it('has unique type names, each an entity or an observable', () => {
    expect(kind.size).toBe(schema.types.length);
    schema.types.forEach((t) => expect(['entity', 'observable']).toContain(t.kind));
  });

  it('includes every observable type of OpenCTI', () => {
    const expected = [
      'Artifact', 'Autonomous-System', 'Directory', 'Domain-Name', 'Email-Addr', 'Email-Message', 'Email-Mime-Part-Type',
      'IPv4-Addr', 'IPv6-Addr', 'Mac-Addr', 'Mutex', 'Network-Traffic', 'Process', 'Software', 'StixFile', 'Url',
      'User-Account', 'Windows-Registry-Key', 'Windows-Registry-Value-Type', 'X509-Certificate',
      'Cryptographic-Key', 'Cryptocurrency-Wallet', 'Hostname', 'User-Agent', 'Text', 'Bank-Account', 'Credential',
      'Phone-Number', 'Tracking-Number', 'Payment-Card', 'Media-Content', 'Persona', 'SSH-Key', 'AI-Prompt', 'IMEI', 'ICCID', 'IMSI',
    ];
    expected.forEach((name) => expect(kind.get(name), name).toBe('observable'));
    expect(schema.types.filter((t) => t.kind === 'observable').length).toBeGreaterThanOrEqual(expected.length);
  });

  it('includes the main entity types, with sub-types kept separate', () => {
    ['Malware', 'Campaign', 'Intrusion-Set', 'Threat-Actor-Group', 'Threat-Actor-Individual', 'Country', 'City', 'Region', 'Sector', 'Individual', 'Organization', 'Language', 'Channel', 'Narrative', 'Report', 'Indicator']
      .forEach((name) => expect(kind.get(name), name).toBe('entity'));
  });

  it('only links known types, with no duplicate links', () => {
    const seen = new Set<string>();
    for (const r of schema.relationships) {
      expect(kind.has(r.from), `${r.from} in ${r.rel}`).toBe(true);
      expect(kind.has(r.to), `${r.to} in ${r.rel}`).toBe(true);
      expect(['built-in', 'new', 'extended']).toContain(r.origin);
      const k = key(r.from, r.rel, r.to);
      expect(seen.has(k), k).toBe(false);
      seen.add(k);
    }
    const seenRefs = new Set<string>();
    for (const r of schema.refs) {
      expect(kind.has(r.from), `${r.from} in ${r.ref}`).toBe(true);
      expect(kind.has(r.to), `${r.to} in ${r.ref}`).toBe(true);
      expect(r.label, r.ref).not.toBe('');
      const k = key(r.from, r.ref, r.to, r.label);
      expect(seenRefs.has(k), k).toBe(false);
      seenRefs.add(k);
    }
  });

  it('has observable-to-observable links', () => {
    const links = [...schema.relationships.map((r) => [r.from, r.to]), ...schema.refs.map((r) => [r.from, r.to])];
    const obsObs = links.filter(([f, t]) => kind.get(f!) === 'observable' && kind.get(t!) === 'observable');
    expect(obsObs.length).toBeGreaterThan(20);
    expect(schema.refs).toContainEqual(expect.objectContaining({ from: 'Domain-Name', to: 'IPv4-Addr', ref: 'obs_resolves-to' }));
  });

  it('has observable-to-entity and entity-to-observable links', () => {
    const rels = schema.relationships;
    expect(rels.some((r) => kind.get(r.from) === 'observable' && kind.get(r.to) === 'entity')).toBe(true);
    expect(rels.some((r) => kind.get(r.from) === 'entity' && kind.get(r.to) === 'observable')).toBe(true);
    expect(rels).toContainEqual({ from: 'Indicator', rel: 'based-on', to: 'IPv4-Addr', origin: 'extended' });
  });

  it('does not model related-to or revoked-by (generic any-to-any links)', () => {
    expect(schema).not.toHaveProperty('genericRels');
    expect(schema.relationships.some((r) => r.rel === 'related-to' || r.rel === 'revoked-by')).toBe(false);
  });

  it('lists containers, each flagged, including the ones the UI hides', () => {
    const flagged = schema.types.filter((t) => t.container).map((t) => t.name).sort();
    expect(flagged).toEqual([...schema.containerRef.containers].sort());
    ['Report', 'Grouping', 'Case-Incident', 'Case-Rfi', 'Case-Rft', 'Note', 'Opinion', 'Observed-Data', 'Task'].forEach((c) => expect(flagged, c).toContain(c));
    expect(schema.containerRef.ref).toBe('object');
  });

  it('keeps bookkeeping references out of the links', () => {
    const names = new Set(schema.refs.map((r) => r.ref));
    ['created-by', 'object-marking', 'object-label', 'external-reference'].forEach((n) => expect(names.has(n), n).toBe(false));
  });
});
