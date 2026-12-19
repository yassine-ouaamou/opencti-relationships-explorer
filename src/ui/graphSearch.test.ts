import { describe, expect, it } from 'vitest';
import { buildGraph } from './graphModel';
import { matchNodes } from './graphSearch';

const g = buildGraph('Malware');

describe('matchNodes', () => {
  it('finds by part of the name, ignoring case', () => expect(matchNodes(g, 'threat actor')).toEqual(expect.arrayContaining(['Threat-Actor-Group', 'Threat-Actor-Individual'])));
  it('treats dashes and spaces as equal, like the sidebar', () => {
    expect(matchNodes(g, 'Intrusion-Set')).toEqual(['Intrusion-Set']);
    expect(matchNodes(g, 'intrusion  set')).toEqual(['Intrusion-Set']);
  });
  it('matches the displayed name too (IPv4 Addr)', () => expect(matchNodes(g, 'ipv4 addr')).toEqual(['IPv4-Addr']));
  it('can match the centre', () => expect(matchNodes(g, 'malware')).toContain('Malware'));
  it('matches nothing for an empty or blank query, and for an unknown name', () => {
    expect(matchNodes(g, '')).toEqual([]);
    expect(matchNodes(g, '   ')).toEqual([]);
    expect(matchNodes(g, 'zzzz')).toEqual([]);
  });
  it('never matches the containers frame', () => expect(matchNodes(buildGraph('Malware'), 'containers')).not.toContain('__containers__'));
});
