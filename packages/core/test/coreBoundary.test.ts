// SPDX-License-Identifier: Apache-2.0
// The core stays headless and accepts data only as inputs:
// zero DOM, network, storage, clock globals, zero Node built-ins or external runtime packages.
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = resolve(ROOT, 'src');
const FORBIDDEN_GLOBALS = new Set([
  'window', 'document', 'localStorage', 'sessionStorage', 'indexedDB', 'fetch',
  'XMLHttpRequest', 'WebSocket', 'EventSource', 'navigator', 'globalThis', 'self',
  'process', 'require', 'Deno', 'Bun',
]);

const within = (file: string, directory: string) => {
  const path = relative(directory, file);
  return path === '' || (!path.startsWith(`..${sep}`) && path !== '..' && !path.startsWith(sep));
};

function scanFile(source: string, filename: string): string[] {
  const tree = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true);
  const errors: string[] = [];
  const report = (node: ts.Node, message: string) => {
    const { line } = tree.getLineAndCharacterOfPosition(node.getStart(tree));
    errors.push(`${relative(SRC, filename)}:${line + 1}: ${message}`);
  };
  const checkImport = (node: ts.Node, specifier: string) => {
    if (!specifier.startsWith('.')) {
      report(node, `external/node import ${specifier}`);
      return;
    }
    const target = resolve(dirname(filename), specifier);
    if (!within(target, SRC) || target.endsWith('.json')) {
      report(node, `import must resolve to code inside src/: ${specifier}`);
      return;
    }
    const candidates = [target, `${target}.ts`, resolve(target, 'index.ts')];
    if (target.endsWith('.js')) candidates.push(target.slice(0, -3) + '.ts');
    const existing = candidates.find(candidate => existsSync(candidate) && ts.sys.fileExists(candidate));
    if (!existing || !within(realpathSync(existing), SRC)) {
      report(node, `missing or escaped import ${specifier}`);
    }
  };
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      checkImport(node, node.moduleSpecifier.text);
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      checkImport(node, node.moduleSpecifier.text);
    } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const specifier = node.arguments[0];
      if (specifier && ts.isStringLiteralLike(specifier)) checkImport(node, specifier.text);
      else report(node, 'nonliteral dynamic import');
    } else if (ts.isIdentifier(node) && FORBIDDEN_GLOBALS.has(node.text)) {
      const parent = node.parent;
      const propertyName = ts.isPropertyAccessExpression(parent) && parent.name === node;
      const propKey = (ts.isPropertyAssignment(parent) || ts.isPropertySignature(parent) || ts.isMethodDeclaration(parent)) && parent.name === node;
      const paramOrDecl = (ts.isParameter(parent) || ts.isVariableDeclaration(parent) || ts.isFunctionDeclaration(parent)) && parent.name === node;
      const typePos = ts.isTypeReferenceNode(parent) || ts.isTypeQueryNode(parent) || ts.isImportTypeNode(parent);
      if (!propertyName && !propKey && !paramOrDecl && !typePos) report(node, `forbidden browser/global identifier ${node.text}`);
    } else if (ts.isNewExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'Date' && node.arguments?.length === 0) {
      report(node, 'implicit clock new Date()');
    } else if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)
      && ts.isIdentifier(node.expression.expression) && node.expression.expression.text === 'Date'
      && node.expression.name.text === 'now') {
      report(node, 'implicit clock Date.now()');
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return errors;
}

function headlessFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...headlessFiles(full));
    } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
      out.push(full);
    }
  }
  return out.sort();
}

describe('headless boundary (@mappingthelaw/core)', () => {
  it('has zero runtime browser, network, storage, clock, or node:* imports in library modules', () => {
    const files = headlessFiles(SRC);
    expect(files.length).toBeGreaterThan(0);
    const problems = files.flatMap(file => scanFile(readFileSync(file, 'utf8'), file));
    expect(problems).toEqual([]);
  });
});
