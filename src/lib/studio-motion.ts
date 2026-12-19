// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// Moving between Studio screens: the pure half (studio-motion.test.ts)
// =============================================================================
// Two questions, answered without a browser so they can be tested:
//   1. Which place does a link open, and is it a place inside the Studio at all?
//   2. Where was this person last in each tool? (Sanity 7 keeps the last three
//      tools open in the background; a menu link has to point at the remembered
//      address for that to be felt.)
// The browser half is src/sanity/ui/screenMotion.tsx. Nothing here names a site.
// =============================================================================

/** The Studio path in an address: the part after "#" when hash-routed, else the path and query. */
export function studioPathOf(href: string, base: string): string | null {
  let url: URL;
  let here: URL;
  try {
    here = new URL(base);
    url = new URL(href, base);
  } catch {
    return null;
  }
  if (url.origin !== here.origin) return null;
  const hashRouted = here.hash.startsWith('#/');
  if (url.hash.startsWith('#/')) return url.pathname === here.pathname ? url.hash.slice(1) : null;
  // In a hash-routed Studio a plain path leaves the Studio.
  return hashRouted ? null : url.pathname + url.search;
}

/** The tool a Studio path belongs to: the first step after the workspace's base path. */
export function toolOfPath(path: string, basePath: string): string | null {
  const base = basePath.replace(/\/+$/, '');
  if (base && path !== base && !path.startsWith(`${base}/`)) return null;
  const rest = path.slice(base.length).replace(/^\/+/, '');
  const first = rest.split(/[/?#]/)[0];
  return first || null;
}

export type Places = Readonly<Record<string, string>>;

/** Remember the address a tool was last at. The same object comes back when nothing changed. */
export function rememberPlace(places: Places, path: string, basePath: string): Places {
  const tool = toolOfPath(path, basePath);
  // "intent" is a doorway, not a place: it turns into a real address a moment later.
  if (!tool || tool === 'intent' || /\/intent\/|__resolve__/.test(path) || places[tool] === path)
    return places;
  return { ...places, [tool]: path };
}

/**
 * Where a tool's menu link goes: back to where you were when you come from another tool, and
 * to the tool's own front page (null) when you are already in it, so a second press is "start over".
 */
export function resumePath(places: Places, tool: string, currentTool?: string): string | null {
  return tool === currentTool ? null : (places[tool] ?? null);
}
