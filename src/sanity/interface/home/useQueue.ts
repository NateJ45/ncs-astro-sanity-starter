// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// useQueue: one Sanity read for a Home card
// =============================================================================
// Runs `fetcher` once when the card appears, again when the browser tab regains
// focus, and a few seconds after a Publish (the kit's PUBLISHED_EVENT), so
// Home's drafts, launch list and refresh items stay honest without polling.
// A failed read gives `failed`, which the cards show as a calm line, never an error.
// =============================================================================
import { useCallback, useEffect, useState } from 'react';
import { useClient } from 'sanity';
import type { SanityClient } from 'sanity';
import { API_VERSION, PUBLISHED_EVENT } from '../../kit/shared';

export type QueueState<T> = { kind: 'loading' } | { kind: 'failed' } | { kind: 'ok'; data: T };

export function useQueue<T>(fetcher: (client: SanityClient) => Promise<T>): QueueState<T> {
  const client = useClient({ apiVersion: API_VERSION });
  const [state, setState] = useState<QueueState<T>>({ kind: 'loading' });

  const load = useCallback(() => {
    fetcher(client)
      .then((data) => setState({ kind: 'ok', data }))
      .catch(() => setState({ kind: 'failed' }));
  }, [client, fetcher]);

  useEffect(() => {
    let soon: number | undefined;
    const afterPublish = () => {
      window.clearTimeout(soon);
      soon = window.setTimeout(load, 4000);
    };
    load();
    window.addEventListener('focus', load);
    window.addEventListener(PUBLISHED_EVENT, afterPublish);
    return () => {
      window.clearTimeout(soon);
      window.removeEventListener('focus', load);
      window.removeEventListener(PUBLISHED_EVENT, afterPublish);
    };
  }, [load]);

  return state;
}
