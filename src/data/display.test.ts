import { describe, expect, it } from 'vitest';
import { GROUPS, HIDDEN_CONTAINERS, groupFor, hasGroup, labelFor } from './display';
import { schema } from './index';

describe('display data', () => {
  it('gives every type in the schema a group', () => {
    const missing = schema.types.filter((t) => !hasGroup(t.name)).map((t) => t.name);
    expect(missing).toEqual([]);
  });

  it('keeps all observables in the Observations group', () => {
    schema.types.filter((t) => t.kind === 'observable').forEach((t) => expect(groupFor(t.name).id, t.name).toBe('observations'));
  });

  it('keeps sub-types as separate types with their own group', () => {
    expect(groupFor('Threat-Actor-Group').id).toBe('threats');
    expect(groupFor('Threat-Actor-Individual').id).toBe('threats');
    expect(groupFor('City').id).toBe('targets');
    expect(groupFor('Country').id).toBe('targets');
  });

  it('puts every container in the Containers group, and hidden ones are real containers', () => {
    schema.types.filter((t) => t.container).forEach((t) => expect(groupFor(t.name).id, t.name).toBe('containers'));
    HIDDEN_CONTAINERS.forEach((n) => expect(schema.types.find((t) => t.name === n)?.container, n).toBe(true));
  });

  it('only uses declared groups, with unique ids and colours', () => {
    expect(new Set(GROUPS.map((g) => g.id)).size).toBe(GROUPS.length);
    expect(new Set(GROUPS.map((g) => g.color)).size).toBe(GROUPS.length);
  });

  it('writes readable labels', () => {
    expect(labelFor('Case-Rfi')).toBe('Request for Information');
    expect(labelFor('Attack-Pattern')).toBe('Attack Pattern');
    expect(labelFor('Country')).toBe('Country');
  });
});

describe('display labels', () => {
  it('shows no dash in any type name', () => {
    schema.types.forEach((t) => expect(labelFor(t.name), t.name).not.toContain('-'));
  });
  it('spaces the names people asked for', () => {
    expect(labelFor('Cryptocurrency-Wallet')).toBe('Cryptocurrency Wallet');
    expect(labelFor('Administrative-Area')).toBe('Administrative Area');
    expect(labelFor('IPv4-Addr')).toBe('IPv4 Addr');
    expect(labelFor('Domain-Name')).toBe('Domain Name');
  });
  it('keeps the written overrides', () => {
    expect(labelFor('Url')).toBe('URL');
    expect(labelFor('Case-Rfi')).toBe('Request for Information');
  });
});
