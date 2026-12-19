// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// =============================================================================
// studio-checkup-addresses - what the build left out, said in the Studio (card 245)
// =============================================================================
// The build never stops for a bad address: it leaves that one thing out and carries on
// (redirects.ts, redirect-guard.ts, short-links.ts, deploy-files.ts). Nobody reads a build
// log, so these Checkup lines say the same thing where the person who can fix it will see it.
// Register with `...addressRules({...})` in src/sanity/kit.config.ts.
// =============================================================================
import { itemsOf, listNames, openFirst, plural } from './studio-checkup.ts';
import type { CheckupRule, Doc, Finding } from './studio-checkup.ts';
import { normalizeRedirectPath } from './redirects.ts';
import { isExpired, normalizeShortAddress, planShortLinks, todayIn } from './short-links.ts';
import type { ShortLinkDoc } from './short-links.ts';
import {
  addressOf,
  addressProblem,
  buildableAddress,
  redirectFromProblem,
  redirectToProblem,
} from './web-address.ts';

export interface AddressRuleOptions {
  /** Each type with a page of its own, and that page's address, as kit.config.ts has them. */
  routes?: Record<string, (slug: string) => string>;
  /** Addresses the website itself uses (RESERVED_SLUGS). */
  reserved?: ReadonlySet<string>;
  /** The site's time zone, for a short link's last day. */
  timeZone?: string;
}

const pathOf = (value: unknown) => normalizeRedirectPath(value);

/** Every published redirect that does nothing, and why. */
export function idleRedirects(
  published: readonly Doc[],
  routes: Record<string, (slug: string) => string>,
): Map<Doc, string> {
  const live = new Set(
    published
      .filter((d) => routes[d._type] && d.archived !== true && addressOf(d.slug))
      .map((d) => pathOf(routes[d._type](addressOf(d.slug)))),
  );
  const why = new Map<Doc, string>();
  const going = new Map<string, Doc>();
  for (const d of published) {
    if (d._type !== 'redirect') continue;
    const from = pathOf(d.from);
    const problem = redirectFromProblem(d.from) ?? redirectToProblem(d.to, d.from);
    if (problem) why.set(d, problem);
    else if (from && live.has(from)) why.set(d, 'A page is at that address now, so the page wins.');
    else if (from) going.set(from, d);
  }
  for (const [start, doc] of going) {
    const seen = new Set<string>();
    let at: string | null = start;
    while (at && going.has(at) && !seen.has(at)) {
      seen.add(at);
      at = pathOf(going.get(at)!.to);
    }
    if (at === start) why.set(doc, 'It sends people round in a circle.');
  }
  return why;
}

export function addressRules(opts: AddressRuleOptions = {}): CheckupRule[] {
  const routes = opts.routes ?? { page: (slug) => `/${slug}` };

  const finding = (
    hits: Map<Doc, string>,
    nameOf: (d: Doc) => string,
    say: Pick<Finding, 'severity' | 'label' | 'itemLabel'> & { tail: string; field: string },
  ): Finding => {
    const docs = [...hits.keys()];
    const { tail, field, ...rest } = say;
    const first = `${nameOf(docs[0])}: ${hits.get(docs[0])}`;
    const more = docs.length > 1 ? ` Also ${listNames(docs.slice(1).map(nameOf))}.` : '';
    return {
      ...rest,
      detail: `${first}${more} ${tail}`,
      ...openFirst(docs, field),
      items: itemsOf(docs, nameOf, () => field),
    };
  };

  return [
    {
      id: 'redirect-left-out',
      // Sites skip the redirect type (it is not a page), so look among everything published.
      run: ({ allPublished }) => {
        const hits = idleRedirects(allPublished, routes);
        if (!hits.size) return null;
        return finding(hits, (d) => `${d.from || 'no old address'} to ${d.to || 'nowhere'}`, {
          severity: 'Worth a look',
          label: `${plural(hits.size, 'redirect')} not in use`,
          itemLabel: 'This redirect is not in use',
          tail: 'The rest of the website is fine. Correct the address, or delete the redirect if nobody needs it.',
          field: 'from',
        });
      },
    },
    {
      id: 'short-link-left-out',
      run: ({ published, allPublished, now }) => {
        const links = published.filter((d) => d._type === 'shortLink');
        if (!links.length) return null;
        const byId = new Map(published.map((d) => [d._id, d]));
        const today = todayIn(new Date(now), opts.timeZone);
        const pages = published.filter((d) => d._type === 'page' && addressOf(d.slug));
        const { skipped } = planShortLinks(
          // A link that has simply run out is not a fault.
          links
            .filter((d) => !isExpired(d.expires, today))
            .map((d) => {
              const page = byId.get((d.page as { _ref?: string } | undefined)?._ref ?? '');
              const route = page && routes[page._type];
              // A page with no route here is one of the site's fixed pages: any path will do.
              const pagePath =
                !page || page.archived ? null : route ? route(addressOf(page.slug)) : '/';
              return { ...(d as ShortLinkDoc), pagePath };
            }),
          {
            reserved: opts.reserved ?? new Set(),
            pages: pages.filter((d) => d.archived !== true).map((d) => addressOf(d.slug)),
            redirects: allPublished
              .filter((d) => d._type === 'redirect' && !redirectFromProblem(d.from))
              .map((d) => String(d.from)),
          },
          today,
        );
        if (!skipped.length) return null;
        const hits = new Map<Doc, string>();
        for (const { address, reason } of skipped) {
          const doc = links.find(
            (d) =>
              !hits.has(d) &&
              (d.address === address || normalizeShortAddress(d.address) === address),
          );
          const sentence = reason[0].toUpperCase() + reason.slice(1);
          if (doc) hits.set(doc, /[.!?]$/.test(sentence) ? sentence : `${sentence}.`);
        }
        if (!hits.size) return null;
        return finding(hits, (d) => `/${String(d.address ?? '')}`, {
          severity: 'Needs doing',
          label: `${plural(hits.size, 'short link')} not working`,
          itemLabel: 'This short link is not working',
          tail: 'Open it, correct it and publish.',
          field: 'address',
        });
      },
    },
    {
      id: 'address-not-built',
      run: ({ published, nameOf }) => {
        const hits = new Map<Doc, string>();
        for (const d of published) {
          const address = addressOf(d.slug);
          if (routes[d._type] && d.archived !== true && address && !buildableAddress(address))
            hits.set(d, addressProblem(address) ?? 'That address is too long.');
        }
        if (!hits.size) return null;
        return finding(hits, nameOf, {
          severity: 'Needs doing',
          label: `${plural(hits.size, 'page')} not on the website because of the address`,
          itemLabel: 'This page is not on the website',
          tail: 'Open it, change the address and publish.',
          field: 'slug',
        });
      },
    },
    {
      id: 'untidy-address',
      run: ({ published, nameOf }) => {
        const hits = new Map<Doc, string>();
        for (const d of published) {
          const address = addressOf(d.slug);
          const problem =
            routes[d._type] &&
            d.archived !== true &&
            buildableAddress(address) &&
            addressProblem(address);
          if (problem) hits.set(d, problem);
        }
        if (!hits.size) return null;
        return finding(hits, nameOf, {
          severity: 'Worth a look',
          label: `${plural(hits.size, 'page')} with an untidy address`,
          itemLabel: 'This address could be tidier',
          tail: 'It still works. If you change one, check whether its old link is forwarded: the Studio tells you when you publish.',
          field: 'slug',
        });
      },
    },
  ];
}
