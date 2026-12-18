import { describe, expect, it } from 'vitest';
import { createModel } from '../core/model';
import { resolveUseCase } from '../core/usecase';
import { groupFor } from './display';
import { schema } from './index';
import { FIMI, PLANNED_USE_CASES, USE_CASES } from './usecases';

const model = createModel(schema);
const group = (t: string) => groupFor(t).id;

describe('use cases', () => {
  it('have unique ids, and planned ones are not also written', () => {
    const ids = [...USE_CASES.map((u) => u.id), ...PLANNED_USE_CASES.map((u) => u.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(USE_CASES.map((u) => [u.id, u] as const))('%s has no mistake in its file', (_id, uc) => {
    expect(resolveUseCase(uc, model, group).errors).toEqual([]);
  });

  it.each(USE_CASES.map((u) => [u.id, u] as const))('%s only shows types that sit in a group with a slot', (_id, uc) => {
    uc.nodes.forEach((n) => expect(groupFor(n.type).slot, n.type).toBeDefined());
  });

  it('FIMI links are all found in the OpenCTI schema', () => {
    const missing = resolveUseCase(FIMI, model, group).checks.filter((c) => !c.found).map((c) => c.text);
    expect(missing).toEqual([]);
  });

  it('FIMI keeps threat actor sub-types and location sub-types as separate nodes', () => {
    const types = FIMI.nodes.map((n) => n.type);
    expect(types).toEqual(expect.arrayContaining(['Threat-Actor-Group', 'Threat-Actor-Individual', 'Country', 'City', 'Region', 'Individual', 'Organization']));
  });
});
