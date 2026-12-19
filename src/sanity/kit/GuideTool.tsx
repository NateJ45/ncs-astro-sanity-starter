// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Site Guide: the help, as a tool (Studio kit, PORTS.md cards 41, 128 and 242)
// =============================================================================
// The guides are the site's own data (src/sanity/guides/content.ts). The screens are in
// kit/guide/. This file gives them the Studio's router and the site's settings.
//
// Every guide has an address: /studio/site-guide/<slug>/<heading>. So a link can be sent to
// someone, Back works, and a reload stays on the page (GUIDE_ROUTE, added in kit/index.tsx).
// =============================================================================

import { route, useRouterState } from 'sanity/router';
import { TourButton, startTour } from './StudioTour';
import { KitAction } from './ui';
import { GuideWiki } from './guide/GuideWiki';
import { useStaffView, useStudioLink } from './shared';
import type { KitConfig } from './types';

export const GUIDE_ROUTE = route.create('/', [
  route.create('/:guide', [route.create('/:section')]),
]);

export function makeGuideTool(config: KitConfig) {
  const { guides, categories, start } = config.guide;
  const { name, email } = config.helper;

  return function GuideTool() {
    const state = useRouterState() as { guide?: string; section?: string } | null;
    const linkTo = useStudioLink();
    const { staffView } = useStaffView(config);
    return (
      <GuideWiki
        guides={guides}
        categories={categories}
        start={start}
        helper={name}
        helperHref={email ? `mailto:${email}` : undefined}
        siteName={config.siteName}
        slug={state?.guide}
        section={state?.section}
        linkTo={linkTo}
        home={linkTo({ tool: 'site-guide' })}
        extra={
          // Card 137: the tours, from here as well as Home.
          config.features.tour && (
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginLeft: -5 }}>
              <KitAction quiet onClick={() => startTour()}>
                Show me around
              </KitAction>
              <TourButton tool="guide" staff={staffView} />
            </div>
          )
        }
      />
    );
  };
}
