// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// The Studio kit's own cards, inside this Home
// =============================================================================
// Nothing the kit's Home offered is lost: this week's jobs, the newsletter, the map of
// every page, the how-to films and the site's own rail cards are drawn here from the same
// kit.config.ts settings. A card whose setting is empty draws nothing.
//
// This week keeps the kit's rules (checklist() in src/lib/studio-kit.ts) and the kit's
// weekly document, so ticks made in either Home are the same ticks.
// =============================================================================

import { useEffect, useState } from 'react';
import { useClient } from 'sanity';
import { useToast } from '@sanity/ui/toast';
import type { KitConfig } from '../../kit/types';
import { API_VERSION, useStudioLink } from '../../kit/shared';
import { PagesMap, Panel, Quiet } from '../../kit/HomeCards';
import { GuideVideos, hasVideo } from '../../kit/GuideVideos';
import { CheckPath, KitAction, KitLoading } from '../../kit/ui';
import { NewsletterCard } from '../../mail/MailHome';
import { checklist, weekDocId, weekKey, weekStart, WEEK_TYPE } from '../../../lib/studio-kit';
import type { CheckResult } from '../../../lib/studio-checkup';
import { pathProgress } from '../../../lib/studio-look';

/** This week's jobs (kit.config.ts thisWeek), ticked by the site's content, the Checkup or a hand. */
export function WeekCard({
  config,
  findings,
}: {
  config: KitConfig;
  /** The Checkup's findings; null while it runs. */
  findings: CheckResult[] | null;
}) {
  const tasks = config.thisWeek;
  const firstDay = config.weekStartsOn;
  const client = useClient({ apiVersion: API_VERSION });
  const linkTo = useStudioLink();
  const toast = useToast();
  const [answers, setAnswers] = useState<Record<string, unknown> | null>(null);
  const [ticked, setTicked] = useState<string[]>([]);
  const [saving, setSaving] = useState<string | null>(null);
  const key = weekKey(new Date(), firstDay);
  const docId = weekDocId(key);

  useEffect(() => {
    let live = true;
    const params = { weekStart: weekStart(new Date(), firstDay), now: new Date().toISOString() };
    const reads = tasks.flatMap((t) =>
      t.query
        ? [
            client
              .fetch<unknown>(t.query, params)
              .then((answer) => [t.id, answer] as const)
              .catch(() => [t.id, false] as const),
          ]
        : [],
    );
    const hand = client
      .fetch<string[] | null>('*[_id == $id][0].ticked', { id: docId })
      .catch(() => null);
    void Promise.all([Promise.all(reads), hand]).then(([pairs, byHand]) => {
      if (!live) return;
      setAnswers(Object.fromEntries(pairs));
      setTicked(byHand ?? []);
    });
    return () => {
      live = false;
    };
  }, [client, tasks, firstDay, docId]);

  // Hand ticks go on this week's own small document, created on the first tick. A new week
  // has a new id, so last week's ticks simply stop counting.
  const toggle = async (id: string, on: boolean) => {
    const before = ticked;
    const rest = ticked.filter((t) => t !== id);
    setSaving(id);
    setTicked(on ? [...rest, id] : rest);
    try {
      await client.createIfNotExists({ _id: docId, _type: WEEK_TYPE, weekOf: key, ticked: [] });
      const patch = client
        .patch(docId)
        .setIfMissing({ ticked: [] })
        .unset([`ticked[@ == "${id}"]`]);
      await (on ? patch.append('ticked', [id]) : patch).commit({ autoGenerateArrayKeys: false });
    } catch {
      setTicked(before);
      toast.push({ status: 'error', title: 'That check did not save. Try again in a moment.' });
    } finally {
      setSaving(null);
    }
  };

  if (tasks.length === 0) return null;
  const clear = findings ? !findings.some((r) => r.severity === 'Needs doing') : null;
  const rows = answers ? checklist(tasks, answers, ticked, clear) : null;
  return (
    <Panel
      tour="home-this-week"
      title={config.thisWeekTitle ?? 'This week'}
      action={
        rows ? (
          <span className="ui-muted">{pathProgress(rows.map((r) => r.done)).text}</span>
        ) : undefined
      }
    >
      {rows === null ? (
        <KitLoading />
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          <CheckPath
            idPrefix="week"
            onToggle={(id, on) => void toggle(id, on)}
            items={tasks.map((t, i) => {
              const row = rows[i];
              const link = t.target ? linkTo(t.target) : null;
              return {
                id: t.id,
                title: t.title,
                detail: t.detail,
                done: row.done,
                tickable: row.tickable,
                busy: saving === t.id,
                note: row.by === 'content' || row.by === 'checkup' ? 'Checked for you.' : undefined,
                action: link ? (
                  <KitAction href={link.href} onClick={link.onClick}>
                    {t.targetLabel ?? 'Do it'}
                  </KitAction>
                ) : undefined,
              };
            })}
          />
          <Quiet>{`The list starts fresh every ${firstDay === 0 ? 'Sunday' : 'Monday'}.`}</Quiet>
        </div>
      )}
    </Panel>
  );
}

export function NewsCard({ config }: { config: KitConfig }) {
  return config.features.mail && config.features.newsletter !== false ? (
    <NewsletterCard helperName={config.helper.name} />
  ) : null;
}

export function PagesCard({ config }: { config: KitConfig }) {
  return config.pages?.length ? <PagesMap groups={config.pages} /> : null;
}

export function VideosCard({ config }: { config: KitConfig }) {
  const linkTo = useStudioLink();
  const guide = linkTo({ tool: 'site-guide' });
  if (!config.features.guide || !config.guide.guides.some(hasVideo)) return null;
  return (
    <Panel title="Watch how it is done" meaning="preview" tour="home-videos">
      <GuideVideos
        guides={config.guide.guides}
        max={3}
        footer={(hidden) =>
          hidden > 0 ? (
            <KitAction quiet href={guide.href} onClick={guide.onClick}>
              {`${hidden} more in the Site Guide`}
            </KitAction>
          ) : null
        }
      />
    </Panel>
  );
}

export function RailCards({ config }: { config: KitConfig }) {
  // The list is fixed for the Studio's life, so the index is a safe key.
  return (config.homeRail ?? []).map((RailCard, i) => <RailCard key={i} />);
}
