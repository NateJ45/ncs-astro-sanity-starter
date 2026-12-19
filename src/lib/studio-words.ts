// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Every name the Studio can show, read from its own code (PORTS.md card 242)
// =============================================================================
// FOR TESTS ONLY (it reads the disk and loads the TypeScript compiler; nothing in the Studio
// or the website imports it). guide-wording.test.ts uses it to fail when a guide names a
// button, menu or screen the Studio does not have.
//
// Where the names come from:
//   1. sanity.config.ts and every file it leads to, following the imports: the desk, the
//      schema, the kit, the interface, the site's own settings. Any whole piece of text in
//      that code counts: a title, a label, the words between two tags.
//   2. The live preview's controls (src/components/preview/), which the Studio frames.
//   3. Sanity's own words, from the language files it ships, minus the ones this Studio
//      rewords (i18n bundles) or renames (REPLACED_NAMES).
// Left out, because they would let a guide agree with itself or with a screen nobody sees:
// the guides, the tours, the test bench, and the kit's old Home (the interface draws its own,
// so from the old one only the parts it imports by name count, such as "Your pages").
// =============================================================================

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import ts from 'typescript';

const ROOT = resolve(import.meta.dirname, '..', '..');

/** Files whose words are not on a screen, by path from the repo root with forward slashes. */
const NOT_A_SCREEN =
  /^src\/sanity\/(guides\/|studio-tours\.ts|kit\/harness\/|kit\/(HomeTool|HomeCards|HomeBanner)\.tsx$)|\.test\.ts$/;

/**
 * Sanity's names for things this Studio draws itself under another name. A guide that uses one
 * is out of date, even though the word is still somewhere in Sanity's files.
 */
export const REPLACED_NAMES = new Set([
  'Structure', // Content (kit.config.ts toolTitles)
  'Presentation', // Live preview
  'Add item',
  'Add item...',
  '+ Add item', // Add a section, or Add
]);

export interface StudioWords {
  /** Whole names. */
  exact: Set<string>;
  /** Names with a part worked out on the spot ("Show all 9"), as patterns. */
  patterns: RegExp[];
  /** How many source files were read. */
  files: number;
}

const tidy = (s: string) =>
  s
    .replace(/\s+/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&(r|l)squo;|[\u2018\u2019]/g, "'")
    .replace(/&(r|l)dquo;|[\u201c\u201d]/g, '"')
    .replace(/&hellip;|\u2026/g, '...')
    .trim();

/** "Sections: 4 on this page" and "Publish..." both name the button; compare them plainly. */
export const plainName = (s: string) => tidy(s).replace(/\.{3}$/, '');

const asModule = (path: string): string | null => {
  for (const p of [
    path,
    `${path}.ts`,
    `${path}.tsx`,
    join(path, 'index.ts'),
    join(path, 'index.tsx'),
  ])
    if (/\.(tsx?|js)$/.test(p) && existsSync(p) && statSync(p).isFile()) return p;
  return null;
};

function resolveImport(file: string, to: string): string | null {
  const path = to.startsWith('.')
    ? resolve(dirname(file), to)
    : to.startsWith('@/')
      ? join(ROOT, 'src', to.slice(2))
      : null;
  return path && asModule(path);
}

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|astro)$/.test(name)) out.push(p);
  }
  return out;
}

/** Names one file takes from another: file path to names. */
type Taken = Map<string, Set<string>>;

/** The text in one file (or only in the parts of it named in `only`), and the files it imports. */
function readSource(
  file: string,
  words: StudioWords,
  keys: Map<string, string>,
  taken: Taken,
  only?: Set<string>,
): string[] {
  let text = readFileSync(file, 'utf8');
  // The compiler does not read .astro: take its script tags and frontmatter as they are.
  if (file.endsWith('.astro'))
    text = [...text.matchAll(/<script[^>]*>([\s\S]*?)<\/script>|^---\n([\s\S]*?)\n---/g)]
      .map((m) => m[1] ?? m[2])
      .join('\n');
  const src = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX);
  const imports: string[] = [];
  const add = (s: string) => {
    const t = plainName(s);
    if (!t || !/\p{L}/u.test(t)) return;
    words.exact.add(t);
    // "Last day (optional)" is "Last day" in a sentence.
    const short = t.replace(/\s\([^()]*\).*$/, '');
    if (short) words.exact.add(short);
  };
  const visit = (n: ts.Node): void => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) {
      if (n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) {
        const from = n.moduleSpecifier.text;
        imports.push(from);
        const named = ts.isImportDeclaration(n) ? n.importClause?.namedBindings : undefined;
        const path = named && ts.isNamedImports(named) && resolveImport(file, from);
        if (path && ts.isNamedImports(named)) {
          const set = taken.get(path) ?? new Set<string>();
          for (const e of named.elements) set.add((e.propertyName ?? e.name).text);
          taken.set(path, set);
        }
      }
      return;
    }
    if (
      ts.isCallExpression(n) &&
      n.expression.kind === ts.SyntaxKind.ImportKeyword &&
      n.arguments[0] &&
      ts.isStringLiteral(n.arguments[0])
    )
      imports.push(n.arguments[0].text);
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) add(n.text);
    else if (ts.isJsxText(n)) add(n.text);
    else if (ts.isTemplateExpression(n)) {
      const parts = [n.head.text, ...n.templateSpans.map((s) => s.literal.text)].map((p) =>
        p.replace(/\s+/g, ' '),
      );
      // Mostly blanks ("${a} ${b}") would match anything.
      if (parts[0].replace(/[^\p{L}]/gu, '').length >= 3)
        words.patterns.push(
          new RegExp(
            `^${parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.{1,60}')}$`,
          ),
        );
    }
    // A reworded Sanity label: { 'action.publish.label': 'Publish' }.
    if (
      ts.isPropertyAssignment(n) &&
      ts.isStringLiteral(n.name) &&
      n.name.text.includes('.') &&
      ts.isStringLiteralLike(n.initializer)
    )
      keys.set(n.name.text, n.initializer.text);
    ts.forEachChild(n, visit);
  };
  if (!only) visit(src);
  else
    for (const s of src.statements) {
      const names = ts.isVariableStatement(s)
        ? s.declarationList.declarations.map((d) => d.name)
        : ts.isFunctionDeclaration(s) && s.name
          ? [s.name]
          : [];
      if (names.some((x) => ts.isIdentifier(x) && only.has(x.text))) visit(s);
    }
  return imports;
}

/** Sanity's shipped English, key by key. */
function sanityWords(reworded: Map<string, string>, words: StudioWords) {
  const lib = dirname(createRequire(import.meta.url).resolve('sanity'));
  for (const name of readdirSync(lib)) {
    if (!/^(resources|locales).*\.js$/.test(name)) continue;
    const text = readFileSync(join(lib, name), 'utf8');
    const src = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
    const visit = (n: ts.Node): void => {
      if (ts.isPropertyAssignment(n) && ts.isStringLiteralLike(n.initializer)) {
        const key = ts.isStringLiteral(n.name) || ts.isIdentifier(n.name) ? n.name.text : '';
        const label = plainName(n.initializer.text.replace(/<\/?[A-Za-z]+\/?>/g, ''));
        if (key && !reworded.has(key) && !REPLACED_NAMES.has(label) && /\p{L}/u.test(label))
          if (!label.includes('{{')) words.exact.add(label);
      }
      ts.forEachChild(n, visit);
    };
    visit(src);
  }
}

let cache: StudioWords | undefined;

export function studioWords(): StudioWords {
  if (cache) return cache;
  const words: StudioWords = { exact: new Set(), patterns: [], files: 0 };
  const reworded = new Map<string, string>();
  const seen = new Set<string>();
  const taken: Taken = new Map();
  const queue = [
    join(ROOT, 'sanity.config.ts'),
    ...walk(join(ROOT, 'src', 'components', 'preview')),
  ];
  while (queue.length) {
    const file = queue.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const name = relative(ROOT, file).replace(/\\/g, '/');
    if (NOT_A_SCREEN.test(name)) continue;
    words.files += 1;
    for (const to of readSource(file, words, reworded, taken)) {
      const next = resolveImport(file, to);
      if (next) queue.push(next);
    }
  }
  for (const part of ['HomeCards', 'HomeBanner']) {
    const file = join(ROOT, 'src', 'sanity', 'kit', `${part}.tsx`);
    const names = taken.get(file);
    if (names) readSource(file, words, reworded, taken, names);
  }
  sanityWords(reworded, words);
  for (const n of REPLACED_NAMES) words.exact.delete(plainName(n));
  return (cache = words);
}

/** Does the Studio show this name anywhere? */
export function studioHas(name: string, words = studioWords()): boolean {
  const n = plainName(name);
  return words.exact.has(n) || words.patterns.some((p) => p.test(n));
}
