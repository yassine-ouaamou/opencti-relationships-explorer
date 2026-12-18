// Queries over the schema. Pure functions, no UI.
import type { Schema, TypeInfo } from './schema';

export type LinkKind = 'relationship' | 'ref' | 'generic';

export interface Link {
  kind: LinkKind;
  /** Relationship type (`uses`) or reference database name (`obs_resolves-to`). */
  name: string;
  /** Human label: the relationship name, or the reference label (`Resolves to`). */
  label: string;
  from: string;
  to: string;
  origin?: 'built-in' | 'new' | 'extended';
}

export interface Neighbor {
  type: string;
  /** Links going from the selected type to this one. */
  out: Link[];
  /** Links going from this type to the selected one. */
  in: Link[];
}

export interface QueryOptions {
  /** Add generic links (related-to, revoked-by) between every pair of types. Off by default. */
  includeGeneric?: boolean;
}

export interface LinkExplanation {
  name: string;
  kind: LinkKind;
  labels: string[];
  pairs: { from: string; to: string }[];
  /** How many pairs come from STIX itself and how many are OpenCTI additions. Only for relationships. */
  origins: { stix: number; openCti: number };
}

export interface Model {
  types: TypeInfo[];
  type(name: string): TypeInfo | undefined;
  /** Links of the selected type to other types, grouped per other type. Self links are not included. */
  neighbors(name: string, opts?: QueryOptions): Neighbor[];
  /** Links from a type to itself (for example Narrative subnarrative-of Narrative). */
  selfLinks(name: string): Link[];
  /** Every type linked to or from this one, by any relationship, with the direction. */
  touching(name: string, opts?: QueryOptions): { type: string; direction: 'out' | 'in' | 'both'; names: string[] }[];
  /** Outgoing (or incoming) link names with the types on the other side. */
  linkTypes(name: string, direction: 'out' | 'in'): { name: string; label: string; kind: LinkKind; origin?: Link['origin']; types: string[] }[];
  /** Type pairs a relationship or reference name is allowed between. */
  pairsOf(linkName: string): { from: string; to: string }[];
  /** What a link name stands for: how many pairs it is allowed between and where it comes from. */
  explain(linkName: string): LinkExplanation | undefined;
  /** Containers that can hold this type through the `objects` reference. Empty for types that cannot be held. */
  containersFor(name: string): string[];
  isContainer(name: string): boolean;
  /** Relationship types allowed between any two types (not listed per pair). */
  genericRels: string[];
  search(query: string): TypeInfo[];
}

export function createModel(schema: Schema): Model {
  const byName = new Map(schema.types.map((t) => [t.name, t]));

  const all: Link[] = [
    ...schema.relationships.map((r): Link => ({ kind: 'relationship', name: r.rel, label: r.rel, from: r.from, to: r.to, origin: r.origin })),
    ...schema.refs.map((r): Link => ({ kind: 'ref', name: r.ref, label: r.label, from: r.from, to: r.to })),
  ];
  const outOf = new Map<string, Link[]>();
  const inTo = new Map<string, Link[]>();
  for (const l of all) {
    (outOf.get(l.from) ?? outOf.set(l.from, []).get(l.from)!).push(l);
    (inTo.get(l.to) ?? inTo.set(l.to, []).get(l.to)!).push(l);
  }
  const genericLinks = (a: string, b: string): Link[] =>
    schema.genericRels.map((name) => ({ kind: 'generic', name, label: name, from: a, to: b }));

  const sortByType = (a: { type: string }, b: { type: string }) => a.type.localeCompare(b.type);

  const neighbors: Model['neighbors'] = (name, opts = {}) => {
    const map = new Map<string, Neighbor>();
    const get = (t: string) => map.get(t) ?? map.set(t, { type: t, out: [], in: [] }).get(t)!;
    for (const l of outOf.get(name) ?? []) if (l.to !== name) get(l.to).out.push(l);
    for (const l of inTo.get(name) ?? []) if (l.from !== name) get(l.from).in.push(l);
    if (opts.includeGeneric && byName.has(name)) {
      for (const t of schema.types) {
        if (t.name === name) continue;
        const n = get(t.name);
        n.out.push(...genericLinks(name, t.name));
        n.in.push(...genericLinks(t.name, name));
      }
    }
    return [...map.values()].sort(sortByType);
  };

  return {
    types: schema.types,
    type: (name) => byName.get(name),
    neighbors,
    selfLinks: (name) => (outOf.get(name) ?? []).filter((l) => l.to === name),
    touching: (name, opts) =>
      neighbors(name, opts).map((n) => ({
        type: n.type,
        direction: n.out.length && n.in.length ? 'both' : n.out.length ? 'out' : 'in',
        names: [...new Set([...n.out, ...n.in].map((l) => l.label))].sort(),
      })),
    linkTypes: (name, direction) => {
      const links = (direction === 'out' ? outOf : inTo).get(name) ?? [];
      const groups = new Map<string, { name: string; label: string; kind: LinkKind; origin?: Link['origin']; types: Set<string> }>();
      for (const l of links) {
        const k = `${l.kind}|${l.name}|${l.label}`;
        const g = groups.get(k) ?? groups.set(k, { name: l.name, label: l.label, kind: l.kind, origin: l.origin, types: new Set() }).get(k)!;
        g.types.add(direction === 'out' ? l.to : l.from);
      }
      return [...groups.values()].map((g) => ({ ...g, types: [...g.types].sort() })).sort((a, b) => a.label.localeCompare(b.label));
    },
    explain: (linkName) => {
      const g = schema.genericRels.includes(linkName);
      const found = all.filter((l) => l.name === linkName);
      if (!found.length && !g) return undefined;
      const first = found[0];
      return {
        name: linkName,
        kind: g ? 'generic' : first!.kind,
        labels: [...new Set(found.map((l) => l.label))],
        pairs: found.map((l) => ({ from: l.from, to: l.to })),
        origins: { stix: found.filter((l) => l.origin === 'built-in').length, openCti: found.filter((l) => l.origin && l.origin !== 'built-in').length },
      };
    },
    pairsOf: (linkName) => all.filter((l) => l.name === linkName).map((l) => ({ from: l.from, to: l.to })),
    containersFor: (name) => (byName.has(name) ? [...schema.containerRef.containers] : []),
    isContainer: (name) => byName.get(name)?.container ?? false,
    genericRels: schema.genericRels,
    search: (query) => {
      const q = query.trim().toLowerCase();
      return q ? schema.types.filter((t) => t.name.toLowerCase().includes(q)) : schema.types;
    },
  };
}
