// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// A stand-in for Sanity's API, for looking at the Studio with nothing real behind it
// =============================================================================
// Answers what the Studio asks on load (queries, documents, the listener) from a list of
// documents held in memory, with groq-js. It says yes to every write and keeps none of them, so
// nothing done on the bench can reach a dataset. PORTS.md card 241.
// =============================================================================
import { createServer } from 'node:http';
import { paramsFromSearch, runQuery } from '../../scripts/snapshot.mjs';

const DRAFT = 'drafts.';

/** The documents a perspective sees. Drafts come back under their published id, as Sanity's do. */
export function inPerspective(docs, perspective = 'raw') {
  const names = String(perspective).split(',');
  if (names.includes('raw')) return docs;
  const published = docs.filter((d) => !d._id.startsWith(DRAFT));
  if (!names.some((n) => n === 'drafts' || n === 'previewDrafts')) return published;
  const drafts = docs.filter((d) => d._id.startsWith(DRAFT));
  const bare = new Set(drafts.map((d) => d._id.slice(DRAFT.length)));
  return [
    ...published.filter((d) => !bare.has(d._id)),
    ...drafts.map((d) => ({ ...d, _id: d._id.slice(DRAFT.length), _originalId: d._id })),
  ];
}

const bodyOf = async (req) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    return {};
  }
};

export function createBenchServer(docs) {
  return createServer(async (req, res) => {
    const cors = {
      'access-control-allow-origin': req.headers.origin ?? '*',
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*',
      'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    };
    const send = (code, body) => {
      res.writeHead(code, { ...cors, 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    if (req.method === 'OPTIONS') return send(204, null);
    try {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      const path = url.pathname.replace(/^\/v[^/]+/, '');
      if (/^\/data\/(listen|live\/events)\//.test(path)) {
        res.writeHead(200, { ...cors, 'content-type': 'text/event-stream' });
        res.write('event: welcome\ndata: {"listenerName":"bench"}\n\n');
        const beat = setInterval(() => res.write(':\n\n'), 10000);
        return req.on('close', () => clearInterval(beat));
      }
      if (path.startsWith('/data/query/')) {
        const post = req.method === 'POST' ? await bodyOf(req) : null;
        const query = post ? post.query : url.searchParams.get('query');
        const params = post ? (post.params ?? {}) : paramsFromSearch(url.searchParams);
        const seen = inPerspective(docs, url.searchParams.get('perspective') ?? 'raw');
        return send(200, { ms: 1, query, result: await runQuery(seen, query, params) });
      }
      if (path.startsWith('/data/doc/')) {
        const ids = decodeURIComponent(path.split('/').slice(4).join('/')).split(',');
        const documents = docs.filter((d) => ids.includes(d._id));
        const omitted = ids
          .filter((id) => !documents.some((d) => d._id === id))
          .map((id) => ({ id, reason: 'existence' }));
        return send(200, { documents, omitted });
      }
      if (/^\/data\/(mutate|actions)\//.test(path)) {
        await bodyOf(req);
        return send(200, { transactionId: 'bench', results: [] });
      }
      if (path.startsWith('/data/history/')) {
        res.writeHead(200, { ...cors, 'content-type': 'application/x-ndjson' });
        return res.end('');
      }
      // Every permission, so the forms can be typed in. Nothing typed is kept.
      if (path.endsWith('/acl')) {
        const permissions = ['read', 'create', 'update', 'history', 'editHistory'];
        return send(200, [{ filter: '_id in path("**")', permissions }]);
      }
      if (/\/(datasets|features|grants|tags|roles)\b/.test(path)) return send(200, []);
      return send(200, {});
    } catch (err) {
      return send(400, { error: { description: String(err?.message ?? err) } });
    }
  });
}

/** Runs in the page before the Studio: every call to Sanity's API goes to the bench instead. */
export function redirectToBench(base) {
  const api = /^https:\/\/[\w.-]*\.?api\.sanity\.(io|work)/;
  const to = (u) => String(u?.url ?? u).replace(api, base);
  const realFetch = window.fetch;
  window.fetch = (input, init) =>
    api.test(String(input?.url ?? input))
      ? realFetch(to(input), {
          ...(input instanceof Request ? { method: input.method } : {}),
          ...init,
        })
      : realFetch(input, init);
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    return open.call(this, method, to(url), ...rest);
  };
  const Source = window.EventSource;
  window.EventSource = class extends Source {
    constructor(url, init) {
      super(to(url), init);
    }
  };
}
