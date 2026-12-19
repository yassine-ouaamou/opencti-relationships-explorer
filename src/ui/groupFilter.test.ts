import { describe, expect, it } from 'vitest';
import { buildGraph } from './graphModel';
import { cleanHidden, groupCounts, hideGroups, toggleHidden } from './groupFilter';

const malware = buildGraph('Malware');

describe('groupCounts', () => {
  it('counts the neighbours of each group, not the centre', () => {
    const c = groupCounts(malware, []);
    const total = c.reduce((a, g) => a + g.count, 0);
    expect(total).toBe(malware.nodes.filter((n) => n.kind === 'type' && !n.selected).length);
    expect(c.find((g) => g.id === 'arsenal')!.count).toBe(malware.nodes.filter((n) => n.group === 'arsenal' && !n.selected && n.kind === 'type').length);
  });
  it('lists groups in the fixed order and only those present', () => {
    const ids = groupCounts(malware, []).map((g) => g.id);
    expect(ids).toEqual(['threats', 'arsenal', 'techniques', 'targets', 'observations', 'containers', 'other'].filter((g) => ids.includes(g as never)));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('marks hidden groups', () => expect(groupCounts(malware, ['threats']).find((g) => g.id === 'threats')!.hidden).toBe(true));
});

describe('hideGroups', () => {
  it('returns the same graph when nothing is hidden', () => expect(hideGroups(malware, [])).toBe(malware));
  it('removes the types of a hidden group and every link that touched them', () => {
    const g = hideGroups(malware, ['threats']);
    expect(g.nodes.some((n) => n.group === 'threats' && !n.selected)).toBe(false);
    const ids = new Set(g.nodes.map((n) => n.id));
    expect(g.edges.every((e) => ids.has(e.source) && ids.has(e.target))).toBe(true);
    expect(g.edges.length).toBeLessThan(malware.edges.length);
  });
  it('never hides the centre, even if its group is hidden', () => {
    const g = hideGroups(malware, ['arsenal']);
    expect(g.nodes.find((n) => n.id === 'Malware')).toBeDefined();
  });
  it('takes the Containers strip away with the containers', () => {
    const g = hideGroups(buildGraph('Malware'), ['containers']);
    expect(g.nodes.some((n) => n.kind === 'strip')).toBe(false);
    expect(g.edges.some((e) => e.id.startsWith('containers->'))).toBe(false);
  });
  it('can hide everything and still keep the centre', () => {
    const g = hideGroups(malware, ['threats', 'arsenal', 'techniques', 'targets', 'observations', 'containers', 'other']);
    expect(g.nodes.map((n) => n.id).filter((id) => id !== 'Any')).toContain('Malware');
    expect(g.nodes.filter((n) => n.kind === 'type')).toHaveLength(1);
  });
  it('keeps "Any type" of a container (it is not a group)', () => {
    const g = hideGroups(buildGraph('Report'), ['threats', 'arsenal']);
    expect(g.nodes.some((n) => n.kind === 'any')).toBe(true);
  });
});

describe('cleanHidden and toggleHidden', () => {
  it('drops unknown ids and repeats, keeps the fixed order', () => expect(cleanHidden(['other', 'nope', 'threats', 'threats'])).toEqual(['threats', 'other']));
  it('toggles a group on and off', () => {
    expect(toggleHidden([], 'arsenal')).toEqual(['arsenal']);
    expect(toggleHidden(['threats', 'arsenal'], 'threats')).toEqual(['arsenal']);
  });
});
