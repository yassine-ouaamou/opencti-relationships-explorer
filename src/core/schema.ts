// Shape of src/data/schema.json (generated from OpenCTI source by scripts/extract-schema.ts).
export type TypeKind = 'entity' | 'observable';

export interface TypeInfo {
  name: string;
  kind: TypeKind;
  /** Abstract parents such as Identity, Location, Threat-Actor, Case, Container. */
  parents: string[];
  container: boolean;
}

/** A standalone relationship (STIX core relationship). */
export interface Relationship {
  from: string;
  rel: string;
  to: string;
  /** built-in = STIX standard, new/extended = OpenCTI additions. */
  origin: 'built-in' | 'new' | 'extended';
}

/** A reference stored inside an object (nested), e.g. resolves-to, language_refs. */
export interface RefLink {
  from: string;
  ref: string;
  to: string;
  label: string;
  stixName: string;
}

export interface Schema {
  source: { repo: string; commit: string };
  types: TypeInfo[];
  relationships: Relationship[];
  refs: RefLink[];
  /** Relationship types allowed between any two types (not listed in `relationships`), e.g. related-to. */
  genericRels: string[];
  /** The `objects` reference: any container can hold any type. Stored once. */
  containerRef: { ref: string; label: string; stixName: string; containers: string[] };
}
