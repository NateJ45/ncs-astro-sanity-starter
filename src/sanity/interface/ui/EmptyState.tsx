// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// Empty states and skeletons for the Studio interface
// =============================================================================
// Draws with the shared classes in ui/surface.ts, so the screen using them must
// include SURFACE_CSS in its <style>.
//
//   EmptyState  an icon (the site's own picture for that meaning when its config
//               has one, emptyArt, otherwise its Studio icon), a short title, one
//               plain line and at most one action. With a `moment`, the site's large
//               drawing for it comes first (its 48px cut: these sit in cards, card 249).
//   Skeleton    grey bars at the height the content will take; `rows` draws
//               pill-plus-line rows for lists that carry a status pill.
// =============================================================================

import type { ComponentType, ReactNode } from 'react';
import { brandIcon } from '../../brandIcons';
import { LargeArt, hasLargeArt } from '../../LargeArt';
import { ui } from '../../../lib/studio-interface';
import type { BrandIconKey } from '../../../lib/studio-icons';
import type { ArtMoment } from '../../../lib/studio-large-art';

export function EmptyState({
  icon,
  moment,
  title,
  children,
  action,
}: {
  /** A meaning (checkup, event, page...): src/lib/studio-icons.ts. */
  icon: BrandIconKey;
  /** What kind of moment this is, for a site with large drawings. */
  moment?: ArtMoment;
  title: string;
  children?: ReactNode;
  /** One link or button, already styled by the caller. */
  action?: ReactNode;
}) {
  const Art = (ui().emptyArt?.[icon] ?? brandIcon(icon)) as ComponentType;
  return (
    <div className="asu-empty asu-fade">
      <span className="asu-empty__art" aria-hidden>
        {moment && hasLargeArt(moment) ? <LargeArt moment={moment} small /> : <Art />}
      </span>
      <p className="asu-empty__title">{title}</p>
      {children ? <p className="asu-empty__text">{children}</p> : null}
      {action ? <div className="asu-empty__action">{action}</div> : null}
    </div>
  );
}

export function Skeleton({
  lines = 3,
  rows = false,
  label,
}: {
  lines?: number;
  /** Draw each line as a pill and a bar, the shape of a list row with a status. */
  rows?: boolean;
  label: string;
}) {
  return (
    <div className="asu-skel" role="status" aria-label={label}>
      {Array.from({ length: lines }, (_, i) =>
        rows ? (
          <span key={i} className="asu-skel__row">
            <span className="asu-skel__dot" />
            <span className="asu-skel__line" />
          </span>
        ) : (
          <span key={i} className="asu-skel__line" />
        ),
      )}
    </div>
  );
}
