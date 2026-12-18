// Curated display data: which fixed group each type belongs to, readable labels, hidden containers.
// Kept by hand. A test makes sure every type in schema.json is covered.
import { schema } from './index';

export type GroupId = 'threats' | 'arsenal' | 'techniques' | 'targets' | 'observations' | 'containers' | 'other';

export interface Group {
  id: GroupId;
  label: string;
  /** Accent colour of the group (dark-theme friendly). */
  color: string;
  /** Fixed place of the group box in use-case views (3x3 grid). Containers have none: they are a strip. */
  slot?: { col: number; row: number };
}

/** The fixed set of groups, in the order shown in lists. */
export const GROUPS: Group[] = [
  { id: 'threats', label: 'Threats', color: '#3aa0ff', slot: { col: 0, row: 1 } },
  { id: 'arsenal', label: 'Arsenal', color: '#2fd07a', slot: { col: 1, row: 1 } },
  { id: 'techniques', label: 'Techniques', color: '#ffb020', slot: { col: 1, row: 0 } },
  { id: 'targets', label: 'Targets', color: '#a66bff', slot: { col: 1, row: 2 } },
  { id: 'observations', label: 'Observations', color: '#b5f23d', slot: { col: 2, row: 1 } },
  { id: 'containers', label: 'Containers', color: '#8fa3c9' },
  { id: 'other', label: 'Other', color: '#ff9aa8', slot: { col: 2, row: 2 } },
];

const members: Record<Exclude<GroupId, 'observations' | 'other'>, string[]> = {
  threats: ['Campaign', 'Incident', 'Intrusion-Set', 'Threat-Actor-Group', 'Threat-Actor-Individual'],
  arsenal: ['Channel', 'Malware', 'Tool', 'Vulnerability'],
  techniques: ['Attack-Pattern', 'Course-Of-Action', 'Narrative', 'Data-Component', 'Data-Source'],
  targets: ['Administrative-Area', 'City', 'Country', 'Region', 'Position', 'Event', 'Individual', 'Organization', 'Sector', 'System', 'SecurityPlatform'],
  containers: ['Report', 'Grouping', 'Case-Incident', 'Case-Rfi', 'Case-Rft', 'Feedback', 'Note', 'Opinion', 'Observed-Data', 'Task'],
};
const otherTypes = ['Language', 'Malware-Analysis', 'Security-Coverage', 'Security-Coverage-Result'];
/** Entities that sit with the observations in OpenCTI's own navigation. */
const observationEntities = ['Indicator', 'Infrastructure'];

const groupOf = new Map<string, GroupId>();
for (const [id, names] of Object.entries(members)) names.forEach((n) => groupOf.set(n, id as GroupId));
otherTypes.forEach((n) => groupOf.set(n, 'other'));
observationEntities.forEach((n) => groupOf.set(n, 'observations'));
schema.types.filter((t) => t.kind === 'observable').forEach((t) => groupOf.set(t.name, 'observations'));

/** Real containers that are left out of the drawing: too light to add value. They stay selectable. */
export const HIDDEN_CONTAINERS = ['Note', 'Opinion', 'Observed-Data', 'Task', 'Feedback'];

const labelOverrides: Record<string, string> = {
  'Case-Incident': 'Incident Response',
  'Case-Rfi': 'Request for Information',
  'Case-Rft': 'Request for Takedown',
  'Course-Of-Action': 'Course of Action',
  StixFile: 'File',
  Url: 'URL',
  SecurityPlatform: 'Security Platform',
};

export function groupFor(type: string): Group {
  const id = groupOf.get(type);
  return GROUPS.find((g) => g.id === id) ?? GROUPS.find((g) => g.id === 'other')!;
}

/** True when the type has an explicit group (used by the coverage test). */
export const hasGroup = (type: string): boolean => groupOf.has(type);

export function labelFor(type: string): string {
  const known = labelOverrides[type];
  if (known) return known;
  const t = schema.types.find((x) => x.name === type);
  return t?.kind === 'observable' ? type : type.replaceAll('-', ' ');
}
