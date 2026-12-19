// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// A local Studio to photograph (PORTS.md card 137)
// =============================================================================
// Used by tools/guide-shots/capture.mjs. It finds or starts the dev server, opens the Studio in Playwright's Chromium
// (light, 1280 wide by default), covers the account avatar and the editor's
// name, refuses every write to Sanity unless asked, and plays steps (click,
// type, wait) from shots.json.
//
// Where it points: `base`, default http://localhost:4321/kit-harness/studio,
// the real Studio signed in as a pretend administrator (card 128). Reads of a
// public dataset work there; a private one needs the dev server's .env read
// token and the real /studio (sign in once in the opened window).
//
// One run at a time: runLock() takes tools/.studio-media.lock (git-ignored).
// Wrap the whole command in the machine's build lock too when other agents
// may be building (docs/agent/studio-kit.md, "Pictures").
// =============================================================================

import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_COVER_NAMES, DEFAULT_COVER_SELECTORS } from '../../scripts/lib/studio-media.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DEFAULT_BASE = 'http://localhost:4321/kit-harness/studio';

/** Hold tools/.studio-media.lock while fn runs. A lock older than 30 minutes is stale. */
export async function runLock(fn) {
  const lock = join(ROOT, 'tools', '.studio-media.lock');
  try {
    if (Date.now() - statSync(lock).mtimeMs > 30 * 60 * 1000)
      rmSync(lock, { recursive: true, force: true });
  } catch {
    /* no lock yet */
  }
  try {
    mkdirSync(lock);
  } catch {
    console.error(
      'Another capture or recording is running (tools/.studio-media.lock). Wait for it, or delete the folder if it is stale.',
    );
    process.exit(75);
  }
  writeFileSync(
    join(lock, 'owner.json'),
    JSON.stringify({ pid: process.pid, at: new Date().toISOString() }),
  );
  const release = () => rmSync(lock, { recursive: true, force: true });
  process.on('SIGINT', () => {
    release();
    process.exit(130);
  });
  try {
    return await fn();
  } finally {
    release();
  }
}

async function reachable(url) {
  try {
    const r = await fetch(url, { redirect: 'manual' });
    return r.status < 500;
  } catch {
    return false;
  }
}

/**
 * The dev server: reuse one already on `base`'s port, or with `serve` start
 * `astro dev` and stop it afterwards. Returns { stop }.
 */
export async function devServer(base, { serve = false } = {}) {
  const origin = new URL(base).origin;
  if (await reachable(origin)) return { stop: () => {} };
  if (!serve) {
    console.error(
      `Nothing answers on ${origin}. Start the dev server (npm run dev) or pass --serve.`,
    );
    process.exit(69);
  }
  const port = new URL(base).port || '4321';
  const bin = join(ROOT, 'node_modules', 'astro', 'bin', 'astro.mjs');
  const child = spawn(process.execPath, [bin, 'dev', '--port', port], {
    cwd: ROOT,
    stdio: 'ignore',
  });
  const until = Date.now() + 180_000;
  while (Date.now() < until) {
    if (await reachable(base)) break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  const stop = () => {
    try {
      if (process.platform === 'win32')
        execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      else child.kill('SIGTERM');
    } catch {
      /* already gone */
    }
  };
  return { stop };
}

/** The script that covers avatars and names, as a page init script (runs before Sanity). */
function coverScript(selectors, names) {
  const css = `${selectors.join(',')}{visibility:hidden!important}`;
  return `(() => {
    const css = ${JSON.stringify(css)};
    const names = ${JSON.stringify(names)};
    const add = () => {
      if (!document.head) return requestAnimationFrame(add);
      const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    };
    add();
    const swap = (node) => {
      const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) {
        for (const n of names) {
          if (t.nodeValue && t.nodeValue.includes(n)) t.nodeValue = t.nodeValue.split(n).join('Editor');
          const first = n.split(' ')[0];
          if (first && t.nodeValue && new RegExp('\\\\b' + first + '\\\\b').test(t.nodeValue)) {
            t.nodeValue = t.nodeValue.replace(new RegExp('\\\\b' + first + '\\\\b', 'g'), 'there');
          }
        }
      }
    };
    new MutationObserver((list) => list.forEach((m) => {
      if (m.type === 'characterData') swap(m.target.parentNode || m.target);
      m.addedNodes.forEach((n) => swap(n));
    })).observe(document, { subtree: true, childList: true, characterData: true });
  })();`;
}

/**
 * Chromium on the Studio.
 * `quiet` marks the kit's welcome, tours and What's new as seen, so they do not
 * cover the screen (pass false to photograph them).
 */
export async function openStudio({
  base = DEFAULT_BASE,
  viewport = { width: 1280, height: 800 },
  cover = {},
  allowWrites = false,
  quiet = true,
} = {}) {
  let chromium;
  try {
    ({ chromium } = await import('@playwright/test'));
  } catch {
    ({ chromium } = await import('playwright'));
  }
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  const selectors = [...DEFAULT_COVER_SELECTORS, ...(cover.selectors ?? [])];
  const names = [...DEFAULT_COVER_NAMES, ...(cover.names ?? [])];
  await context.addInitScript({ content: coverScript(selectors, names) });
  if (quiet) {
    await context.addInitScript({
      content: `try { localStorage.setItem('ncs-studio-kit:quiet', '1'); } catch {}`,
    });
  }
  if (!allowWrites) {
    // Never change the dataset from a picture run: refuse mutations and actions.
    await context.route(/\.sanity\.io\/.*\/data\/(mutate|actions)\//, (route) => route.abort());
    await context.route(/\.sanity\.io\/.*\/assets\/(images|files)\//, (route) =>
      route.request().method() === 'GET' ? route.continue() : route.abort(),
    );
  }
  const page = await context.newPage();
  // Open a Studio path. The real /studio is hash-routed (base ending in '#'), so
  // a deep link loads directly. The harness uses browser history and its page
  // only exists at the root (trailingSlash 'always'), so load the root once and
  // then move inside the app, as a click on a tool tab would.
  const hashed = base.includes('#');
  const root = hashed ? base : base.replace(/\/?$/, '/');
  const basePath = hashed ? '' : new URL(root).pathname.replace(/\/$/, '');
  const go = async (path = '/') => {
    const p = path.startsWith('/') ? path : `/${path}`;
    if (hashed) {
      await page.goto(base + p, { waitUntil: 'domcontentloaded' });
    } else {
      if (!page.url().startsWith(new URL(root).origin + basePath)) {
        // A first load under 600px wide sends the harness to /home with no trailing
        // slash, which the dev server answers with a 404: load it wide, then narrow it.
        const want = page.viewportSize();
        if (want && want.width < 600)
          await page.setViewportSize({ width: 1280, height: want.height });
        await page.goto(root, { waitUntil: 'domcontentloaded' });
        await page.waitForLoadState('networkidle', { timeout: 40_000 }).catch(() => {});
        if (want && want.width < 600) {
          await page.waitForTimeout(1500);
          await page.setViewportSize(want);
        }
      }
      if (p !== '/' || new URL(page.url()).pathname !== basePath + '/') {
        await page.evaluate(
          (to) => {
            history.pushState(null, '', to);
            dispatchEvent(new PopStateEvent('popstate'));
          },
          basePath + (p === '/' ? '/' : p),
        );
      }
    }
    await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
  };
  return { browser, context, page, go };
}

/** A step's target: CSS, or 'text:Words' for the first visible element with those words. */
export function locate(page, target) {
  if (target.startsWith('text:')) return page.getByText(target.slice(5), { exact: false }).first();
  if (target.startsWith('role:')) {
    const [role, name] = target.slice(5).split('|');
    return page.getByRole(role, name ? { name } : {}).first();
  }
  return page.locator(target).first();
}

/** Play one step (STEP_KINDS in scripts/lib/studio-media.mjs), then pause. */
export async function playStep(page, go, step) {
  const t = step.target ? locate(page, step.target) : null;
  switch (step.do) {
    case 'goto':
      await go(step.path);
      break;
    case 'waitFor':
      await t.waitFor({ state: 'visible', timeout: step.timeout ?? 20_000 });
      break;
    case 'scroll':
      await t.scrollIntoViewIfNeeded();
      break;
    case 'hover':
      await t.hover();
      break;
    case 'click':
      await t.click();
      break;
    case 'type':
      await t.click();
      await page.keyboard.type(step.text, { delay: step.delay ?? 45 });
      break;
    case 'press':
      await page.keyboard.press(step.key);
      break;
    case 'wait':
      break;
  }
  const pause = step.do === 'wait' ? step.ms : (step.ms ?? 500);
  if (pause) await page.waitForTimeout(pause);
}
