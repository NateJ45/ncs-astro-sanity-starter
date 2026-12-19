#!/usr/bin/env node
// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Look at the whole Studio, at every size, with no sign-in (PORTS.md card 241)
// =============================================================================
//   node tools/studio-bench/shoot.mjs                      # every screen, 4 widths, light + dark
//   node tools/studio-bench/shoot.mjs --only home,table --widths 1280 --schemes light
//   node tools/studio-bench/shoot.mjs --looks quiet,ledger,poster --only home
//   node tools/studio-bench/shoot.mjs --serve              # leave it open to click around
//   node tools/studio-bench/shoot.mjs --hold               # only the servers, for your own script
//
// Starts the dev server's harness (/kit-harness/studio/, the real sanity.config.ts signed in as a
// pretend administrator) on its own port and answers every Sanity request from this computer: the
// site's ci/sanity-snapshot.ndjson.gz, or the sample documents in docs.mjs. Nothing is written
// anywhere. Pictures go to .studio-shots/ (git-ignored). Exits 1 when a screen scrolls sideways,
// throws, or never draws; the dev server it started is stopped either way.
//
// Wrap it in the machine's build lock when other sessions may be building.
// Screens: SCREENS below, plus the site's own in tools/studio-bench/screens.json
// ({ "name": "structure/journal;journalEntry" }).
// =============================================================================
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { listen, readSnapshot, SNAPSHOT_FILE } from '../../scripts/snapshot.mjs';
import { BENCH_DOCS } from './docs.mjs';
import { createBenchServer, redirectToBench } from './server.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : args[i + 1];
};
const list = (name, fallback) => flag(name, fallback).split(',').filter(Boolean);

/** Paths after the harness's own. */
const SCREENS = {
  home: 'home',
  overview: 'structure/overview',
  guide: 'site-guide',
  checkup: 'checkup',
  ...(existsSync(join(HERE, 'screens.json'))
    ? JSON.parse(readFileSync(join(HERE, 'screens.json'), 'utf8'))
    : {}),
};

const port = Number(flag('port', '4587'));
const out = resolve(ROOT, flag('out', '.studio-shots'));
// Someone else's server on this port would answer for ours, with its own 404s.
if (
  await fetch(`http://localhost:${port}/`).then(
    () => true,
    () => false,
  )
) {
  console.error(`Port ${port} is in use by another program. Pass --port with a free one.`);
  process.exit(75);
}
const docs = existsSync(join(ROOT, SNAPSHOT_FILE)) ? readSnapshot() : BENCH_DOCS;
const bench = await listen(createBenchServer(docs));
const base = `http://localhost:${port}/kit-harness/studio`;

const dev = spawn('npx', ['astro', 'dev', '--port', String(port)], {
  cwd: ROOT,
  shell: process.platform === 'win32',
  stdio: ['ignore', 'pipe', 'pipe'],
  env: {
    ...process.env,
    ASTRO_DEV_BACKGROUND: '0',
    PUBLIC_SANITY_PROJECT_ID: process.env.PUBLIC_SANITY_PROJECT_ID || 'bench',
    PUBLIC_SANITY_DATASET: process.env.PUBLIC_SANITY_DATASET || 'production',
  },
});
let log = '';
for (const s of [dev.stdout, dev.stderr]) s.on('data', (d) => (log += d));
function stop() {
  if (process.platform === 'win32') {
    try {
      execFileSync('taskkill', ['/PID', String(dev.pid), '/T', '/F'], { stdio: 'ignore' });
    } catch {
      /* already gone */
    }
  } else dev.kill();
  bench.server.closeAllConnections();
  bench.server.close();
}
process.on('SIGINT', () => {
  stop();
  process.exit(130);
});

async function ready() {
  for (let i = 0; i < 60; i++) {
    if (dev.exitCode !== null) break;
    const ok = await fetch(`${base}/`, { headers: { accept: 'text/html' } }).then(
      (r) => r.ok,
      () => false,
    );
    if (ok) return;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`the dev server did not start:\n${log.slice(-2000)}`);
}

const problems = [];
let browser;
let warmed = false;
try {
  await ready();
  if (args.includes('--hold')) {
    console.log(`Holding ${base}/ with Sanity at ${bench.url}. Stop with Ctrl+C.`);
    await new Promise(() => setInterval(() => {}, 1e6));
  }
  browser = await chromium.launch({ headless: !args.includes('--serve') });
  if (args.includes('--serve')) {
    const context = await browser.newContext({ viewport: null });
    await context.addInitScript(redirectToBench, bench.url);
    const page = await context.newPage();
    await page.goto(`${base}/`);
    console.log(`Open at ${base}/. Close the window to stop.`);
    await page.waitForEvent('close', { timeout: 0 });
  } else {
    mkdirSync(out, { recursive: true });
    const names = list('only', Object.keys(SCREENS).join(','));
    for (const scheme of list('schemes', 'light,dark')) {
      for (const width of list('widths', '320,375,1280,1440').map(Number)) {
        const context = await browser.newContext({
          viewport: { width, height: width < 700 ? 780 : 900 },
          reducedMotion: 'reduce',
        });
        await context.addInitScript(redirectToBench, bench.url);
        await context.addInitScript((s) => {
          localStorage.setItem('sanityStudio:ui:colorScheme', s);
          // The welcome and the first tour would cover every picture.
          localStorage.setItem('ncs-bench', '1');
        }, scheme);
        for (const look of list('looks', 'site')) {
          for (const name of names) {
            const page = await context.newPage();
            const errors = [];
            page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
            if (args.includes('--verbose')) {
              page.on(
                'console',
                (m) => m.type() === 'error' && console.log('  ', m.text().slice(0, 300)),
              );
              page.on('requestfailed', (r) => console.log('   failed', r.url().slice(0, 160)));
            }
            const q = look === 'site' ? '' : `?studio-look=${look}`;
            const id = [name, look === 'site' ? '' : look, width, scheme].filter(Boolean).join('-');
            // The dev server reloads the page when it first meets a new package, and the reload lands on
            // an inner address it has no page for. Load it, let that happen, and load it again.
            await page.goto(`${base}/${q}`);
            if (!warmed) {
              await page.waitForTimeout(15000);
              await page.goto(`${base}/${q}`);
              warmed = true;
            }
            const drawn = await page
              .waitForSelector(flag('wait', '[data-si-shell], [data-testid="studio-layout"]'), {
                timeout: 90000,
              })
              .then(
                () => true,
                () => false,
              );
            // Astro has no page at the Studio's inner addresses, so go there from inside.
            await page.evaluate((to) => {
              history.pushState(null, '', to);
              dispatchEvent(new PopStateEvent('popstate'));
            }, `/kit-harness/studio/${SCREENS[name]}`);
            await page.waitForTimeout(Number(flag('settle', '4500')));
            for (const label of ['Skip', 'Not now', 'Close the welcome']) {
              const b = page.getByRole('button', { name: label, exact: true }).first();
              if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
            }
            const over = await page.evaluate(
              () => document.documentElement.scrollWidth - window.innerWidth,
            );
            await page.screenshot({ path: join(out, `${id}.png`) });
            if (!drawn) problems.push(`${id}: the Studio never drew`);
            if (over > 0) problems.push(`${id}: scrolls sideways by ${over}px`);
            for (const e of new Set(errors)) problems.push(`${id}: ${e}`);
            console.log(`${id}${over > 0 ? ` OVERFLOW ${over}` : ''}`);
            await page.close();
          }
        }
        await context.close();
      }
    }
  }
} catch (err) {
  problems.push(String(err?.message ?? err));
} finally {
  await browser?.close();
  stop();
}
if (problems.length) {
  console.error(`\n${problems.length} to look at:\n- ${problems.join('\n- ')}`);
  process.exitCode = 1;
} else console.log(`\nAll clean. Pictures in ${out}`);
if (args.includes('--clean')) rmSync(out, { recursive: true, force: true });
