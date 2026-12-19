// What the hover card says about a type. Pure: only reads the model.
import type { Model } from '../../core/model';
import { groupFor, labelFor } from '../../data/display';

export interface CardFacts {
  id: string;
  name: string;
  group: string;
  kind: 'Entity' | 'Observable';
  /** How many link types go out of, and come into, this type. */
  outCount: number;
  inCount: number;
  /** The link names that connect the most types, to offer "explain a link". */
  topLinks: { name: string; label: string }[];
}

const TOP = 3;

export function cardFacts(model: Model, id: string): CardFacts | undefined {
  const info = model.type(id);
  if (!info) return undefined;
  const out = model.linkTypes(id, 'out'), inn = model.linkTypes(id, 'in');
  const seen = new Set<string>();
  const topLinks = [...out, ...inn]
    .sort((a, b) => b.types.length - a.types.length || a.label.localeCompare(b.label))
    .filter((l) => (seen.has(l.name) ? false : (seen.add(l.name), true)))
    .slice(0, TOP)
    .map((l) => ({ name: l.name, label: l.label }));
  return { id, name: labelFor(id), group: groupFor(id).label, kind: info.kind === 'observable' ? 'Observable' : 'Entity', outCount: out.length, inCount: inn.length, topLinks };
}
