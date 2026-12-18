// Extracts the relationship model from OpenCTI source into src/data/schema.json.
// Usage: node scripts/extract-schema.ts <opencti-graphql/src> <commit-sha> [out.json]
// Run by hand when you want to refresh the snapshot. Reads source only, runs nothing from it.
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import { createEvaluator } from './ast.ts';
import type { Schema, TypeInfo, Relationship, RefLink } from '../src/core/schema.ts';

const A_SDO = 'Stix-Domain-Object';
const A_SCO = 'Stix-Cyber-Observable';
const A_CORE = 'Stix-Core-Object';
const A_META = 'Stix-Meta-Object';
const A_INTERNAL = 'Internal-Object';
const A_CONTAINER = 'Container';

// Nested refs that describe bookkeeping (who created it, markings, labels...), not knowledge links.
export const EXCLUDED_REFS = new Set([
  'created-by', 'object-marking', 'object-label', 'external-reference', 'kill-chain-phase',
  'object-organization', 'object-assignee', 'object-participant', 'granted', 'creator', 'internal-file', 'work',
]);

export function extract(src: string, commit: string): Schema {
  const files: string[] = [];
  const walk = (d: string) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) { if (!['generated', 'node_modules', '__generated__'].includes(f.name)) walk(p); }
      else if ((p.endsWith('.ts') || p.endsWith('.js')) && !p.endsWith('.d.ts') && !p.endsWith('.test.ts')) files.push(p);
    }
  };
  walk(src);
  const program = ts.createProgram(files, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, skipLibCheck: true, noEmit: true, allowJs: true });
  const ev = createEvaluator(program);
  const sources = program.getSourceFiles().filter((sf) => sf.fileName.startsWith(src));

  // ---- 1. type hierarchy: parent -> children
  const children = new Map<string, Set<string>>();
  const addChild = (parent: string, child: string) => {
    if (!children.has(parent)) children.set(parent, new Set());
    children.get(parent)!.add(child);
  };
  const moduleDefs: { name: string; category: string; rels: ts.Node[]; refs: ts.Node[] }[] = [];
  const registerCalls: { type: string; refs: ts.Node[] }[] = [];
  const mapping: ts.ObjectLiteralExpression[] = [];
  const checkFns: ts.VariableDeclaration[] = [];

  for (const sf of sources) {
    const visit = (n: ts.Node) => {
      if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)) {
        const method = n.expression.name.text, owner = n.expression.expression.getText();
        if (owner === 'schemaTypesDefinition' && method === 'register' && n.arguments.length === 2) {
          const parent = ev.str(n.arguments[0]), kids = ev.strArr(n.arguments[1]);
          if (parent && kids) kids.forEach((k) => addChild(parent, k));
        }
        if (method === 'registerRelationsRef' && n.arguments.length === 2) {
          const type = ev.str(n.arguments[0]), refs = ev.arr(n.arguments[1]);
          if (type && refs) registerCalls.push({ type, refs });
        }
      }
      if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'checkStixCoreRelationshipMapping') checkFns.push(n);
      if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'stixCoreRelationshipsMapping' && n.initializer && ts.isObjectLiteralExpression(n.initializer)) mapping.push(n.initializer);
      if (ts.isObjectLiteralExpression(n)) {
        const o = ev.obj(n)!;
        const t = ev.obj(o.get('type'));
        const rels = ev.arr(o.get('relations'));
        if (t?.get('name') && rels) {
          moduleDefs.push({ name: ev.str(t.get('name'))!, category: ev.str(t.get('category')) ?? '', rels, refs: ev.arr(o.get('relationsRefs')) ?? [] });
        }
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  if (mapping.length !== 1) throw new Error('stixCoreRelationshipsMapping not found exactly once');

  for (const m of moduleDefs) {
    switch (m.category) {
      case 'Threat-Actor': case 'Location': case 'Identity': case A_CONTAINER:
        addChild(m.category, m.name); addChild(A_SDO, m.name); break;
      case 'Case': addChild('Case', m.name); addChild(A_CONTAINER, m.name); addChild(A_SDO, m.name); break;
      case A_SDO: addChild(A_SDO, m.name); break;
      case A_META: addChild(A_META, m.name); break;
      case A_INTERNAL: addChild(A_INTERNAL, m.name); break;
      case '': break;
      default: throw new Error('Unknown module category: ' + m.category);
    }
  }

  const leaves = (name: string, seen = new Set<string>()): string[] => {
    const kids = children.get(name);
    if (!kids || seen.has(name)) return [name];
    seen.add(name);
    return [...kids].flatMap((k) => leaves(k, seen));
  };
  const hashed = 'Stix-Cyber-Observable-Hashed-Observable';
  const scoLeaves = [...new Set(leaves(A_SCO).concat(leaves(hashed)).filter((n) => n !== A_SCO && n !== hashed))];
  const sdoLeaves = [...new Set(leaves(A_SDO))].filter((n) => !children.has(n) && !['Case'].includes(n));
  const universe = new Set([...sdoLeaves, ...scoLeaves]);
  const isObservable = new Set(scoLeaves);
  const expand = (name: string): string[] => {
    if (name === A_CORE) return [...universe];
    if (name === A_SCO) return scoLeaves;
    const out = leaves(name).filter((n) => universe.has(n));
    return [...new Set(out)];
  };

  // ---- 2. core relationships
  const rels: Relationship[] = [];
  const originOf = (v: string | undefined): Relationship['origin'] => {
    if (v === 'builtin') return 'built-in';
    if (v === 'new' || v === 'extended') return v;
    throw new Error('Unknown relationship origin: ' + v);
  };
  const addRel = (fromName: string, rel: string, toName: string, origin: Relationship['origin']) => {
    for (const f of expand(fromName)) for (const t of expand(toName)) rels.push({ from: f, rel, to: t, origin });
  };
  for (const prop of mapping[0]!.properties) {
    if (!ts.isPropertyAssignment(prop) || !ts.isComputedPropertyName(prop.name)) continue;
    const key = ev.str(prop.name.expression);
    if (!key) throw new Error('Cannot read mapping key: ' + prop.name.getText());
    const i = key.indexOf('_');
    const [from, to] = [key.slice(0, i), key.slice(i + 1)];
    for (const item of ev.arr(prop.initializer) ?? []) {
      const o = ev.obj(item)!;
      addRel(from, ev.str(o.get('name'))!, to, originOf(ev.str(o.get('type'))));
    }
  }
  for (const m of moduleDefs) {
    for (const r of m.rels) {
      const ro = ev.obj(r)!;
      for (const tg of ev.arr(ro.get('targets')) ?? []) {
        const to = ev.obj(tg)!;
        addRel(m.name, ev.str(ro.get('name'))!, ev.str(to.get('name'))!, originOf(ev.str(to.get('type'))));
      }
    }
  }

  // Relationship types allowed between any two types: the first `if` of checkStixCoreRelationshipMapping.
  const genericRels: string[] = [];
  const fn = checkFns[0]?.initializer;
  if (!fn || !ts.isArrowFunction(fn) || !ts.isBlock(fn.body)) throw new Error('checkStixCoreRelationshipMapping not found');
  const firstIf = fn.body.statements.find(ts.isIfStatement);
  const collect = (e: ts.Node) => {
    const x = ev.strip(e);
    if (ts.isBinaryExpression(x) && x.operatorToken.kind === ts.SyntaxKind.BarBarToken) { collect(x.left); collect(x.right); }
    else if (ts.isBinaryExpression(x) && x.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken) {
      const v = ev.str(x.right); if (v) genericRels.push(v);
    }
  };
  if (!firstIf) throw new Error('Generic relationship check not found');
  collect(firstIf.expression);
  if (!genericRels.includes('related-to')) throw new Error('related-to not found in generic relationships: ' + genericRels.join());

  // ---- 3. nested refs
  type Checker = (toType: string) => boolean;
  const checkerFor = (refObj: Map<string, ts.Node>, fn: ts.Node | undefined): Checker => {
    if (!fn) {
      const toTypes = ev.strArr(refObj.get('toTypes'));
      if (!toTypes) throw new Error('Ref without checker and without toTypes: ' + ev.str(refObj.get('name')));
      const set = new Set(toTypes.flatMap(expand));
      return (t) => set.has(t);
    }
    const f = ev.strip(fn);
    if (!ts.isArrowFunction(f)) throw new Error('Unsupported checker: ' + f.getText());
    const param = f.parameters[1]?.name.getText() ?? 'toType';
    const test = (e: ts.Node, t: string): boolean => {
      const x = ev.strip(e);
      if (ts.isBinaryExpression(x)) {
        const op = x.operatorToken.kind;
        if (op === ts.SyntaxKind.EqualsEqualsEqualsToken) {
          const l = x.left.getText() === param ? x.right : x.left;
          return ev.str(l) === t;
        }
        if (op === ts.SyntaxKind.BarBarToken) return test(x.left, t) || test(x.right, t);
      }
      if (ts.isCallExpression(x) && ts.isPropertyAccessExpression(x.expression) && x.expression.name.text === 'includes') {
        const target = x.expression.expression;
        if (x.arguments[0]?.getText() === param) {
          const list = ev.strArr(target);
          if (!list) throw new Error('Unsupported includes list: ' + x.getText());
          return list.includes(t);
        }
        if (target.getText() === `getParentTypes(${param})`) return expand(ev.str(x.arguments[0])!).length > 0 && (ev.str(x.arguments[0]) === A_SCO ? isObservable.has(t) : false);
      }
      throw new Error('Unsupported checker expression: ' + x.getText());
    };
    return (t) => test(f.body, t);
  };

  const refObjOf = (el: ts.Node): { obj: Map<string, ts.Node>; check: Checker } => {
    const node = ev.resolveExpr(el);
    if (ts.isCallExpression(node) && node.expression.getText() === 'buildRelationRef') {
      const obj = ev.obj(node.arguments[0])!;
      return { obj, check: checkerFor(obj, node.arguments[1]) };
    }
    const obj = ev.obj(node);
    if (!obj) throw new Error('Unsupported ref expression: ' + el.getText().slice(0, 80));
    return { obj, check: checkerFor(obj, undefined) };
  };

  const refs: RefLink[] = [];
  const addRefs = (typeName: string, els: ts.Node[]) => {
    const fromTypes = expand(typeName);
    if (!fromTypes.length) return;
    for (const el of els) {
      const { obj, check } = refObjOf(el);
      const db = ev.str(obj.get('databaseName')) ?? '';
      if (EXCLUDED_REFS.has(db)) continue;
      const stixName = ev.str(obj.get('stixName')) ?? '';
      const label = ev.str(obj.get('label')) ?? db;
      const targets = [...universe].filter(check);
      for (const f of fromTypes) for (const t of targets) refs.push({ from: f, ref: db, to: t, label, stixName });
    }
  };
  for (const c of registerCalls) addRefs(c.type, c.refs);
  for (const m of moduleDefs) addRefs(m.name, m.refs);

  // The `objects` reference (container -> anything) is stored once, not expanded.
  const containers = [...new Set(expand(A_CONTAINER))].sort();
  const objectsRef = { ref: 'object', label: 'Contains', stixName: 'object_refs', containers };
  const keptRefs = refs.filter((r) => r.ref !== 'object');

  const uniq = <T,>(list: T[]): T[] => [...new Map(list.map((x) => [JSON.stringify(x), x])).values()];
  const parentsOf = (n: string) => ['Identity', 'Location', 'Threat-Actor', 'Case', A_CONTAINER].filter((p) => leaves(p).includes(n) && p !== n);
  const types: TypeInfo[] = [...universe].sort().map((name) => ({
    name,
    kind: isObservable.has(name) ? 'observable' : 'entity',
    parents: parentsOf(name),
    container: containers.includes(name),
  }));
  // The same link can be declared twice with different origins; keep the most standard one.
  const rank = { 'built-in': 0, extended: 1, new: 2 } as const;
  const dedupeRels = (list: Relationship[]): Relationship[] => {
    const best = new Map<string, Relationship>();
    for (const r of list) {
      const k = `${r.from}|${r.rel}|${r.to}`;
      const cur = best.get(k);
      if (!cur || rank[r.origin] < rank[cur.origin]) best.set(k, r);
    }
    return [...best.values()];
  };
  const byKey = (a: object, b: object) => JSON.stringify(a).localeCompare(JSON.stringify(b));
  return {
    source: { repo: 'OpenCTI-Platform/opencti', commit },
    types,
    relationships: dedupeRels(rels).sort(byKey),
    refs: uniq(keptRefs).sort(byKey),
    genericRels: genericRels.sort(),
    containerRef: objectsRef,
  };
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) {
  const [src, commit, out = 'src/data/schema.json'] = process.argv.slice(2);
  if (!src || !commit) throw new Error('Usage: node scripts/extract-schema.ts <opencti-graphql/src> <commit-sha> [out.json]');
  const schema = extract(path.resolve(src), commit);
  fs.writeFileSync(out, JSON.stringify(schema, null, 1) + '\n');
  console.log(`types ${schema.types.length}, relationships ${schema.relationships.length}, refs ${schema.refs.length}`);
}
