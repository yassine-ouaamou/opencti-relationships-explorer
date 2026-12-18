import { describe, expect, it } from 'vitest';
import { createModel } from '../core/model';
import { schema as real } from './index';

describe('with the real schema', () => {
  const rm = createModel(real);

  it('Malware is linked to observables and entities', () => {
    const types = rm.neighbors('Malware').map((n) => n.type);
    expect(types).toContain('Domain-Name');
    expect(types).toContain('Intrusion-Set');
  });

  it('every type has at least one link, a self link or a container role', () => {
    const lonely = real.types.filter((t) => !rm.neighbors(t.name).length && !rm.selfLinks(t.name).length && !t.container).map((t) => t.name);
    expect(lonely).toEqual([]);
  });

  it('Narrative links to itself', () => {
    expect(rm.selfLinks('Narrative').length).toBeGreaterThan(0);
  });
});
