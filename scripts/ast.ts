// Small helpers to read constants out of OpenCTI's TypeScript source with the compiler API.
import ts from 'typescript';

export type Evaluator = ReturnType<typeof createEvaluator>;

export function createEvaluator(program: ts.Program) {
  const checker = program.getTypeChecker();

  const strip = (n: ts.Node): ts.Node => {
    let cur = n;
    while (ts.isParenthesizedExpression(cur) || ts.isAsExpression(cur) || ts.isSatisfiesExpression(cur) || ts.isNonNullExpression(cur)) cur = cur.expression;
    return cur;
  };

  const declarationOf = (id: ts.Node): ts.Declaration | undefined => {
    let sym = checker.getSymbolAtLocation(id);
    if (!sym) return undefined;
    if (sym.flags & ts.SymbolFlags.Alias) sym = checker.getAliasedSymbol(sym);
    return sym.valueDeclaration ?? sym.declarations?.[0];
  };

  /** The expression a name points to (const initializer), following imports. */
  const resolveExpr = (n: ts.Node): ts.Node => {
    const node = strip(n);
    if (ts.isIdentifier(node)) {
      const decl = declarationOf(node);
      if (decl && ts.isVariableDeclaration(decl) && decl.initializer) return resolveExpr(decl.initializer);
      if (decl && ts.isShorthandPropertyAssignment(decl)) return node;
    }
    return node;
  };

  /** Evaluate string expressions: literals, templates, const names. */
  const str = (n: ts.Node | undefined): string | undefined => {
    if (!n) return undefined;
    const node = resolveExpr(n);
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
    if (ts.isTemplateExpression(node)) {
      let out = node.head.text;
      for (const span of node.templateSpans) {
        const v = str(span.expression);
        if (v === undefined) return undefined;
        out += v + span.literal.text;
      }
      return out;
    }
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
      const a = str(node.left), b = str(node.right);
      return a !== undefined && b !== undefined ? a + b : undefined;
    }
    return undefined;
  };

  /** Elements of an array expression (names resolved through consts and spreads). */
  const arr = (n: ts.Node | undefined): ts.Node[] | undefined => {
    if (!n) return undefined;
    const node = resolveExpr(n);
    if (!ts.isArrayLiteralExpression(node)) return undefined;
    const out: ts.Node[] = [];
    for (const el of node.elements) {
      if (ts.isSpreadElement(el)) {
        const inner = arr(el.expression);
        if (!inner) return undefined;
        out.push(...inner);
      } else out.push(el);
    }
    return out;
  };

  const strArr = (n: ts.Node | undefined): string[] | undefined => {
    const els = arr(n);
    if (!els) return undefined;
    const out: string[] = [];
    for (const e of els) {
      const v = str(e);
      if (v === undefined) return undefined;
      out.push(v);
    }
    return out;
  };

  /** Properties of an object literal (follows names, resolves spreads of other literals). */
  const obj = (n: ts.Node | undefined): Map<string, ts.Node> | undefined => {
    if (!n) return undefined;
    const node = resolveExpr(n);
    if (!ts.isObjectLiteralExpression(node)) return undefined;
    const out = new Map<string, ts.Node>();
    for (const p of node.properties) {
      if (ts.isSpreadAssignment(p)) {
        const inner = obj(p.expression);
        inner?.forEach((v, k) => out.set(k, v));
      } else if (ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name))) out.set(p.name.text, p.initializer);
      else if (ts.isShorthandPropertyAssignment(p)) out.set(p.name.text, p.name);
    }
    return out;
  };

  return { checker, resolveExpr, str, arr, strArr, obj, declarationOf, strip };
}
