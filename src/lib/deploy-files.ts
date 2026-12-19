// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// =============================================================================
// deploy-files - take out what Cloudflare would refuse (PORTS.md card 245)
// =============================================================================
// One line Cloudflare cannot read in _redirects or _headers makes it refuse the WHOLE upload,
// so nothing anybody publishes reaches the website. scripts/check-deploy-files.mjs runs these
// over the finished files, as the last step of `npm run build`: a bad line is left out and
// named in the log, and the rest of the site goes live.
//
// The rules are Cloudflare's (developers.cloudflare.com/workers/platform/limits, "Static
// Assets", and the checks in wrangler's parseRedirects/parseHeaders, read 2026-12-19):
//   _redirects  2 or 3 parts; a path, then a path or https://; status 200, 301, 302, 303, 307
//               or 308; 1,000 characters; 2,000 plain rules, then 100 with * or :name (after
//               the first of those every rule counts as one); no old address twice.
//   _headers    2,000 characters a line; 100 rules; "name: value" under a path.
// A loop uploads fine, but nobody can open either page, so a line that closes one goes too.
//
// Pure string work, unit-tested in deploy-files.test.ts.
// =============================================================================

export interface RemovedLine {
  /** Line number in the file as it was. */
  line: number;
  text: string;
  why: string;
}
export interface Cleaned {
  text: string;
  removed: RemovedLine[];
}

const STATUS = new Set([200, 301, 302, 303, 307, 308]);
export const LIMITS = {
  redirectLine: 1000,
  redirectStatic: 2000,
  redirectDynamic: 100,
  headerLine: 2000,
  headerRules: 100,
} as const;

const isDynamic = (from: string) => /\*|:[A-Za-z]\w*/.test(from);

/** The path as Cloudflare compares it, or null when it cannot be read. */
function asPath(value: string): string | null {
  try {
    return new URL(`//${value.startsWith('/') ? value : `/${value}`}`, 'relative://').pathname;
  } catch {
    return null;
  }
}

interface Rule {
  line: number;
  text: string;
  from: string;
  /** The path it goes to on this site, or null for another website. */
  to: string | null;
}

/** Why one line cannot be used, or the rule it holds. */
function readRedirect(text: string): string | Omit<Rule, 'line' | 'text'> {
  if (text.length > LIMITS.redirectLine) return `it is over ${LIMITS.redirectLine} characters`;
  const parts = text.replace(/\s+#.*$/, '').split(/\s+/);
  if (parts.length < 2) return 'it does not say where to go';
  if (parts.length > 3) return 'there is a space inside an address';
  const [rawFrom, rawTo, status = '302'] = parts;
  const from = /^[a-z]+:\/\//i.test(rawFrom) ? null : asPath(rawFrom);
  if (!from) return 'the old address must be on this website';
  if (!STATUS.has(Number(status))) return `"${status}" is not a kind of redirect`;
  const external = /^https:\/\/+[^/]/.test(rawTo);
  if (!external && !rawTo.startsWith('/'))
    return 'where it goes must start with a slash or https://';
  if (external && Number(status) === 200) return 'a 200 rule cannot go to another website';
  const to = external ? null : asPath(rawTo.split(/[?#]/)[0]);
  if (!external && !to) return 'where it goes cannot be read';
  if (to && /\/index(?:\.html)?$/.test(to) && (from.endsWith('/') || from.endsWith('/*')))
    return 'it would send people round in a circle';
  return { from, to };
}

/**
 * A _redirects file without the lines Cloudflare would refuse. `isPage` says whether a real
 * page is built at a path: when two rules point at each other, the one that hides a page goes.
 */
export function cleanRedirects(
  text: string,
  isPage: (path: string) => boolean = () => false,
): Cleaned {
  const lines = text.split(/\r?\n/);
  const removed: RemovedLine[] = [];
  const out = new Set<number>();
  const drop = (i: number, why: string) => {
    out.add(i);
    removed.push({ line: i + 1, text: lines[i].trim(), why });
  };

  const rules = new Map<string, Rule>();
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const read = readRedirect(line);
    if (typeof read === 'string') return drop(i, read);
    const first = rules.get(read.from);
    if (first) return drop(i, `line ${first.line} already forwards that address`);
    rules.set(read.from, { line: i + 1, text: line, ...read });
  });

  // Loops, between plain rules. The host adds a missing last slash, so "/b" also meets "/b/".
  // A 200 rule answers in place, so it never sends anybody on.
  const next = (r: Rule) =>
    r.to === null || /\s200$/.test(r.text)
      ? undefined
      : (rules.get(r.to) ?? (r.to.endsWith('/') ? undefined : rules.get(`${r.to}/`)));
  const settled = new Set<Rule>();
  for (const start of [...rules.values()]) {
    if (isDynamic(start.from)) continue;
    const trail: Rule[] = [];
    let at: Rule | undefined = start;
    while (at && !settled.has(at) && !trail.includes(at) && rules.get(at.from) === at) {
      trail.push(at);
      at = next(at);
      if (at && isDynamic(at.from)) at = undefined;
    }
    if (at && trail.includes(at)) {
      const loop = trail.slice(trail.indexOf(at));
      const last = [...loop].sort((a, b) => b.line - a.line)[0];
      const hiding = loop.filter((r) => isPage(r.from));
      for (const r of hiding.length ? hiding : [last]) {
        rules.delete(r.from);
        drop(r.line - 1, 'it would send people round in a circle');
      }
    }
    trail.forEach((r) => settled.add(r));
  }

  // Too many. Cloudflare counts everything after the first rule with * or :name as one of the
  // 100, so when that is the trouble the plain rules move above it first.
  const left = lines.map((_, i) => i).filter((i) => !out.has(i));
  const byLine = new Map([...rules.values()].map((r) => [r.line - 1, r]));
  const isRule = (i: number) => byLine.has(i);
  const firstDynamic = left.findIndex((i) => isRule(i) && isDynamic(byLine.get(i)!.from));
  let order = left;
  if (
    firstDynamic >= 0 &&
    left.slice(firstDynamic).filter(isRule).length > LIMITS.redirectDynamic
  ) {
    const dynamic = (i: number) => isRule(i) && isDynamic(byLine.get(i)!.from);
    order = [...left.filter((i) => !dynamic(i)), ...left.filter(dynamic)];
  }
  let plain = 0;
  let patterns = 0;
  for (const i of order) {
    if (!isRule(i)) continue;
    const dynamic = isDynamic(byLine.get(i)!.from);
    const over = dynamic
      ? (patterns += 1) > LIMITS.redirectDynamic
      : (plain += 1) > LIMITS.redirectStatic;
    if (over)
      drop(
        i,
        `the website already has ${dynamic ? LIMITS.redirectDynamic : LIMITS.redirectStatic}`,
      );
  }

  if (!removed.length) return { text, removed };
  removed.sort((a, b) => a.line - b.line);
  return {
    text: order
      .filter((i) => !out.has(i))
      .map((i) => lines[i])
      .join('\n'),
    removed,
  };
}

/** A _headers file without the lines Cloudflare would refuse. */
export function cleanHeaders(text: string): Cleaned {
  const lines = text.split(/\r?\n/);
  const removed: RemovedLine[] = [];
  const keep: string[] = [];
  let rules = 0;
  /** 'none' before the first path, 'skip' under a path that was taken out. */
  let under: 'none' | 'skip' | 'ok' = 'none';
  lines.forEach((raw, i) => {
    const line = raw.trim();
    const drop = (why: string) => removed.push({ line: i + 1, text: line, why });
    if (!line || line.startsWith('#')) return void keep.push(raw);
    if (line.length > LIMITS.headerLine) {
      if (/^(?:\/|[^\s]+:\/\/)/.test(line)) under = 'skip';
      return void drop(`it is over ${LIMITS.headerLine} characters`);
    }
    if (/^(?:\/|[^\s]+:\/\/)/.test(line)) {
      const wild = (line.match(/\*/g) ?? []).length;
      under = 'skip';
      if (/\s/.test(line)) return void drop('there is a space inside the address');
      if (wild > 1 || (wild && /:splat(?!\w)/.test(line)))
        return void drop('an address can have only one *');
      if ((rules += 1) > LIMITS.headerRules)
        return void drop(`the file already has ${LIMITS.headerRules} rules`);
      under = 'ok';
      return void keep.push(raw);
    }
    if (under === 'skip') return void drop('its address was left out');
    if (under === 'none') return void drop('it comes before any address');
    if (line.startsWith('! ')) return void keep.push(raw);
    const colon = line.indexOf(':');
    const name = line.slice(0, Math.max(colon, 0)).trim();
    if (!name || /\s/.test(name) || !line.slice(colon + 1).trim())
      return void drop('it is not a name and a value');
    keep.push(raw);
  });
  return removed.length ? { text: keep.join('\n'), removed } : { text, removed };
}
