// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// =============================================================================
// check-deploy-files.mjs - the last step of `npm run build` (PORTS.md card 245)
// =============================================================================
// Reads the finished dist/client/_redirects and _headers, leaves out any line Cloudflare
// would refuse, and names it. It must stay LAST: after the adapter, the integrations in
// astro.config.mjs and build-csp.mjs have all written to them. One bad entry must never stop
// the whole website from updating, so this never fails a build. The rules and their tests are
// in src/lib/deploy-files.ts.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { cleanHeaders, cleanRedirects } from '../src/lib/deploy-files.ts';

const ROOT = resolve(process.argv[2] ?? 'dist/client');

/** Is a real page built at this path? */
function isPage(path) {
  try {
    return existsSync(join(ROOT, decodeURIComponent(path), 'index.html'));
  } catch {
    return false;
  }
}

for (const [name, clean] of [
  ['_redirects', (text) => cleanRedirects(text, isPage)],
  ['_headers', cleanHeaders],
]) {
  const file = join(ROOT, name);
  if (!existsSync(file)) continue;
  const { text, removed } = clean(readFileSync(file, 'utf8'));
  for (const { line, text: bad, why } of removed) {
    const shown = bad.length > 160 ? `${bad.slice(0, 160)}...` : bad;
    const message = `left out of ${name}, line ${line}: "${shown}" (${why})`;
    // A GitHub warning shows on the run's own page, not only in the log.
    console.warn(
      process.env.GITHUB_ACTIONS ? `::warning::${message}` : `[deploy-files] ${message}`,
    );
  }
  if (removed.length) writeFileSync(file, text);
  console.log(
    `[deploy-files] ${name}: ${removed.length ? `${removed.length} line(s) left out` : 'ready to upload'}`,
  );
}
