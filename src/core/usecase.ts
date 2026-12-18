// Use cases are written by hand. This resolves them against the schema and reports what is missing.
import type { Model } from './model';

export interface UseCaseLink {
  /** A type name, `set:Name` (a list of types written once) or `@group` (a whole group box). */
  from: string;
  /** Relationship type or reference name, exactly as in the schema. */
  rel: string;
  to: string;
}
export interface UseCaseDef {
  id: string;
  name: string;
  description: string;
  /** Types shown, with their place inside their group box. */
  nodes: { type: string; c: number; r: number }[];
  /** Named lists of types, so a link can be written once for several sub-types. */
  sets?: Record<string, string[]>;
  links: UseCaseLink[];
}

export interface ResolvedEdge {
  from: string;
  to: string;
  /** Relationship names found for this pair, or the written name when nothing was found. */
  rels: string[];
  found: boolean;
  /** True when drawn between two group boxes. */
  groupLevel: boolean;
}

export interface Resolved {
  edges: ResolvedEdge[];
  /** One line per written link: ok or to check. */
  checks: { text: string; found: boolean }[];
  /** Mistakes in the file itself (unknown type, link to a type that is not shown...). */
  errors: string[];
}

const isGroup = (e: string) => e.startsWith('@');
const isSet = (e: string) => e.startsWith('set:');

export function resolveUseCase(def: UseCaseDef, model: Model, groupOf: (type: string) => string, label: (type: string) => string = (t) => t): Resolved {
  const errors: string[] = [];
  const shown = new Set(def.nodes.map((n) => n.type));
  def.nodes.forEach((n) => { if (!model.type(n.type)) errors.push(`Unknown type: ${n.type}`); });
  const dup = def.nodes.map((n) => `${groupOf(n.type)}|${n.c}|${n.r}`).filter((k, i, a) => a.indexOf(k) !== i);
  dup.forEach((k) => errors.push(`Two types share a place: ${k}`));

  const members = (endpoint: string): string[] => {
    if (isGroup(endpoint)) {
      const g = endpoint.slice(1);
      const list = def.nodes.map((n) => n.type).filter((t) => groupOf(t) === g);
      if (!list.length) errors.push(`No type of group ${g} is shown (${endpoint})`);
      return list;
    }
    if (isSet(endpoint)) {
      const set = def.sets?.[endpoint.slice(4)];
      if (!set) { errors.push(`Unknown set: ${endpoint}`); return []; }
      set.forEach((t) => { if (!shown.has(t)) errors.push(`Set ${endpoint} names ${t}, which is not shown`); });
      return set.filter((t) => shown.has(t));
    }
    if (!shown.has(endpoint)) errors.push(`Link uses ${endpoint}, which is not shown`);
    return shown.has(endpoint) ? [endpoint] : [];
  };
  const exists = (a: string, rel: string, b: string) => model.pairsOf(rel).some((p) => p.from === a && p.to === b);

  const merged = new Map<string, ResolvedEdge>();
  const checks: Resolved['checks'] = [];
  const push = (from: string, to: string, rel: string, found: boolean, groupLevel: boolean) => {
    const key = `${from}|${to}|${groupLevel}`;
    const cur = merged.get(key);
    if (!cur) merged.set(key, { from, to, rels: [rel], found, groupLevel });
    else { if (!cur.rels.includes(rel)) cur.rels.push(rel); cur.found = cur.found && found; }
  };

  for (const l of def.links) {
    const pretty = (e: string) => (isGroup(e) || isSet(e) ? e : label(e));
    const text = `${pretty(l.from)} ${l.rel} ${pretty(l.to)}`;
    const fromM = members(l.from), toM = members(l.to);
    const groupLevel = isGroup(l.from) || isGroup(l.to);
    if (!fromM.length || !toM.length) { checks.push({ text, found: false }); continue; }
    const pairs = fromM.flatMap((a) => toM.map((b) => [a, b] as const)).filter(([a, b]) => exists(a, l.rel, b));
    if (groupLevel) {
      if (pairs.length) push(isGroup(l.from) ? l.from : fromM[0]!, isGroup(l.to) ? l.to : toM[0]!, l.rel, true, true);
      else push(isGroup(l.from) ? l.from : fromM[0]!, isGroup(l.to) ? l.to : toM[0]!, l.rel, false, true);
    } else if (isSet(l.from) || isSet(l.to)) {
      if (pairs.length) pairs.forEach(([a, b]) => push(a, b, l.rel, true, false));
      else push(fromM[0]!, toM[0]!, l.rel, false, false);
    } else {
      push(fromM[0]!, toM[0]!, l.rel, pairs.length > 0, false);
    }
    checks.push({ text, found: pairs.length > 0 });
  }
  return { edges: [...merged.values()], checks, errors };
}
