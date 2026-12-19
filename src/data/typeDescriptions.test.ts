import { describe, expect, it } from 'vitest';
import { schema } from '.';
import { typeDescriptions } from './typeDescriptions';

const names = schema.types.map((t) => t.name);

describe('type descriptions', () => {
  it('has no description for a type that no longer exists', () => {
    expect(Object.keys(typeDescriptions).filter((k) => !names.includes(k))).toEqual([]);
  });
  it('has no empty or placeholder text', () => {
    for (const [k, v] of Object.entries(typeDescriptions)) {
      expect(v.trim().length, k).toBeGreaterThan(10);
      expect(v, k).not.toMatch(/todo|tbd|lorem|no description/i);
    }
  });
  it('lists the types still to write (the owner provides these)', () => {
    const missing = names.filter((n) => !typeDescriptions[n]);
    expect(missing).toEqual(['AI-Prompt', 'Persona', 'Security-Coverage', 'Security-Coverage-Result', 'SecurityPlatform', 'Tracking-Number']);
  });
});
