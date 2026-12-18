// Use cases, written by hand. Each lists the types shown, where they sit in their group box,
// and the key links. Links are checked against schema.json by a test (and shown as "to check" in the UI).
//
// Link endpoints: a type name, `set:Name` (a list of types written once, sub-types stay separate nodes),
// or `@group` (a whole group box, for "everything in Threats uses everything in Techniques").
import type { UseCaseDef } from '../core/usecase';

export const FIMI: UseCaseDef = {
  id: 'fimi',
  name: 'FIMI / Disinformation',
  description: 'Narratives pushed through channels and media by actors, aimed at audiences. Written by hand from the example diagram.',
  nodes: [
    { type: 'Narrative', c: 0, r: 0 }, { type: 'Attack-Pattern', c: 0, r: 1 },
    { type: 'Threat-Actor-Group', c: 0, r: 0 }, { type: 'Threat-Actor-Individual', c: 0, r: 1 }, { type: 'Campaign', c: 1, r: 0 }, { type: 'Incident', c: 1, r: 1 },
    { type: 'Channel', c: 0, r: 0 }, { type: 'Tool', c: 0, r: 1 },
    { type: 'Organization', c: 0, r: 0 }, { type: 'Event', c: 1, r: 0 }, { type: 'Individual', c: 2, r: 0 }, { type: 'Sector', c: 3, r: 0 },
    { type: 'Country', c: 0, r: 1 }, { type: 'City', c: 1, r: 1 }, { type: 'Region', c: 2, r: 1 }, { type: 'System', c: 3, r: 1 },
    { type: 'Administrative-Area', c: 0, r: 2 }, { type: 'Position', c: 2, r: 2 },
    { type: 'Media-Content', c: 0, r: 0 }, { type: 'Url', c: 0, r: 1 }, { type: 'User-Account', c: 0, r: 2 }, { type: 'Infrastructure', c: 0, r: 3 },
    { type: 'Language', c: 0, r: 0 },
  ],
  sets: {
    actors: ['Threat-Actor-Group', 'Threat-Actor-Individual'],
    identities: ['Individual', 'Organization', 'Sector', 'System'],
    locations: ['Country', 'City', 'Region', 'Administrative-Area', 'Position'],
  },
  links: [
    { from: '@threats', rel: 'uses', to: '@techniques' },
    { from: '@arsenal', rel: 'uses', to: '@techniques' },
    { from: 'Narrative', rel: 'subnarrative-of', to: 'Narrative' },
    { from: 'Campaign', rel: 'attributed-to', to: 'set:actors' },
    { from: 'Incident', rel: 'attributed-to', to: 'Campaign' },
    { from: 'Incident', rel: 'attributed-to', to: 'set:actors' },
    { from: 'Channel', rel: 'belongs-to', to: 'set:actors' },
    { from: '@threats', rel: 'uses', to: '@arsenal' },
    { from: 'Channel', rel: 'amplifies', to: 'Channel' },
    { from: 'Channel', rel: 'uses', to: 'Tool' },
    { from: 'Channel', rel: 'belongs-to', to: 'set:identities' },
    { from: 'Channel', rel: 'publishes', to: 'Media-Content' },
    { from: 'Channel', rel: 'publishes', to: 'Url' },
    { from: 'Channel', rel: 'belongs-to', to: 'User-Account' },
    { from: 'Channel', rel: 'uses', to: 'Infrastructure' },
    { from: '@threats', rel: 'targets', to: '@targets' },
    { from: '@arsenal', rel: 'targets', to: '@targets' },
    { from: 'Event', rel: 'located-at', to: 'set:locations' },
    { from: 'Organization', rel: 'located-at', to: 'Country' },
    { from: 'Channel', rel: 'uses', to: 'Language' },
  ],
};

export const USE_CASES: UseCaseDef[] = [FIMI];

/** Planned, not written yet. Shown greyed out in the list so the owner sees what is coming. */
export const PLANNED_USE_CASES = [
  { id: 'ransomware', name: 'Ransomware' },
  { id: 'phishing', name: 'Phishing' },
  { id: 'vulnerability', name: 'Vulnerability management' },
  { id: 'infrastructure', name: 'Infrastructure tracking' },
];
