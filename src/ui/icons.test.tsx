import { describe, expect, it } from 'vitest';
import { iconFor, typesWithGenericIcon, typesWithoutIcon } from './icons';

describe('icons', () => {
  it('gives every type an icon', () => {
    expect(typesWithoutIcon()).toEqual([]);
  });

  it('uses distinct icons for entity types that look different', () => {
    expect(iconFor('Malware')).not.toBe(iconFor('Campaign'));
    expect(iconFor('Threat-Actor-Group')).not.toBe(iconFor('Threat-Actor-Individual'));
    expect(iconFor('City')).not.toBe(iconFor('Country'));
  });

  it('lists the observables that share the generic icon', () => {
    const generic = typesWithGenericIcon();
    expect(generic).toContain('Domain-Name');
    expect(generic.length).toBeGreaterThan(30);
    expect(iconFor('Domain-Name')).toBe(iconFor('IPv4-Addr'));
  });
});
