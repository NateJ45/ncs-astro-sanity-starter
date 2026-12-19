// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care.
// =============================================================================
// SectionHeader - the top of the wide section editor
// =============================================================================
// When a section of a page opens, this sits above its fields: a picture of the
// section type, the section's own heading (or its type when it has none yet),
// its type, "Section 3 of 9", arrows to the section before and after, and "See
// it on the page", which opens the live preview at that section.
//
// Nothing here writes data. The arrows ask the form to open a sibling section
// (Sanity's own onPathOpen, the same as clicking that row in the list); the link
// is a Studio address that opens the Presentation tool with the section focused,
// which scrolls the preview to it. Inside the Presentation tool already, the link
// becomes "Show it in the preview", which focuses the section there.
// =============================================================================

import { useCallback, useRef, useState, type MouseEvent } from 'react';
import { useFormValue, useWorkspace, type ObjectInputProps, type Path } from 'sanity';
import { useFormCallbacks } from '../internals';
import { useRouter, useRouterState } from 'sanity/router';
import { ArrowLeftIcon } from '@sanity/icons/ArrowLeft';
import { ArrowRightIcon } from '@sanity/icons/ArrowRight';
import { LaunchIcon } from '@sanity/icons/Launch';
import { EyeOpenIcon } from '@sanity/icons/EyeOpen';
import {
  plainTypeTitle,
  positionLabel,
  presentationIntentHref,
  previewPathFor,
  sectionDisplayName,
  sectionPosition,
} from '../../../lib/section-editor';
import { SINGLETON_PREVIEW_PATHS } from '../../resolve';
import { useWideDialog } from './useWideDialog';
import { sectionThumbnailPath } from '../../../lib/section-picker';

type KeyedSegment = { _key: string };
const isKeyed = (seg: unknown): seg is KeyedSegment =>
  typeof seg === 'object' && seg !== null && typeof (seg as KeyedSegment)._key === 'string';

/** The picture of the section type, or its icon when there is no picture. */
function Thumb({ type, Icon }: { type: string; Icon?: React.ComponentType }) {
  const url = sectionThumbnailPath(type);
  const [failed, setFailed] = useState(false);
  return (
    <span className="ase-head__thumb" aria-hidden="true">
      {url && !failed ? (
        <img src={url} alt="" loading="lazy" onError={() => setFailed(true)} />
      ) : Icon ? (
        <span className="ase-head__icon">
          <Icon />
        </span>
      ) : null}
    </span>
  );
}

export function SectionHeader({ input }: { input: ObjectInputProps }) {
  const { path, schemaType, value } = input;
  const headRef = useRef<HTMLElement>(null);
  useWideDialog(headRef);
  const keySeg = path[path.length - 1];
  const key = isKeyed(keySeg) ? keySeg._key : undefined;
  const arrayPath = path.slice(0, -1) as Path;
  const arrayField = typeof arrayPath[arrayPath.length - 1] === 'string' ? arrayPath : null;

  const items = useFormValue(arrayPath) as Array<{ _key?: string }> | undefined;
  const docId = useFormValue(['_id']) as string | undefined;
  const docType = useFormValue(['_type']) as string | undefined;
  const slug = useFormValue(['slug', 'current']) as string | undefined;
  const { onPathOpen, onPathFocus } = useFormCallbacks();
  const { basePath } = useWorkspace();
  const router = useRouter();
  const tool = useRouterState((s) => (s as { tool?: string }).tool);

  const pos = sectionPosition(items, key);
  const typeTitle = plainTypeTitle(schemaType.title, 'Section');
  const name = sectionDisplayName(value) ?? typeTitle;

  const go = useCallback(
    (k: string | undefined) => {
      if (k) onPathOpen([...arrayPath, { _key: k }]);
    },
    [arrayPath, onPathOpen],
  );

  // "See it on the page": only for a document with a page of its own, and only for a
  // section in the page's top-level list (the path is one array and one key).
  const previewPath = previewPathFor(docType, slug, SINGLETON_PREVIEW_PATHS);
  const topLevel = arrayField && arrayPath.length === 1 && typeof arrayPath[0] === 'string';
  const inPresentation = tool === 'presentation';
  const href =
    !inPresentation && topLevel && previewPath && docId && docType && key
      ? presentationIntentHref({
          basePath,
          id: docId,
          type: docType,
          arrayField: arrayPath[0] as string,
          key,
          previewPath,
        })
      : undefined;

  const openPreview = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!href || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    router.navigateUrl({ path: href });
  };

  return (
    <header ref={headRef} className="ase-head" data-section-editor="">
      <Thumb type={schemaType.name} Icon={schemaType.icon as React.ComponentType | undefined} />
      <div className="ase-head__words">
        <p className="ase-head__name">{name}</p>
        <p className="ase-head__meta">
          <span>{typeTitle}</span>
          {pos && (
            <>
              <span aria-hidden="true" className="ase-head__dot">
                ·
              </span>
              <span>{positionLabel(pos)}</span>
            </>
          )}
        </p>
      </div>
      <div className="ase-head__actions">
        {href && (
          <a className="ase-head__link" href={href} onClick={openPreview}>
            <LaunchIcon aria-hidden="true" />
            <span>See it on the page</span>
          </a>
        )}
        {inPresentation && topLevel && key && (
          <button type="button" className="ase-head__link" onClick={() => onPathFocus(path)}>
            <EyeOpenIcon aria-hidden="true" />
            <span>Show it in the preview</span>
          </button>
        )}
        {pos && pos.total > 1 && (
          <span className="ase-head__steps" role="group" aria-label="Move between sections">
            <button
              type="button"
              className="ase-head__step"
              onClick={() => go(pos.prevKey)}
              disabled={!pos.prevKey}
              aria-label="Previous section"
              title="Previous section"
            >
              <ArrowLeftIcon aria-hidden="true" />
            </button>
            <button
              type="button"
              className="ase-head__step"
              onClick={() => go(pos.nextKey)}
              disabled={!pos.nextKey}
              aria-label="Next section"
              title="Next section"
            >
              <ArrowRightIcon aria-hidden="true" />
            </button>
          </span>
        )}
      </div>
    </header>
  );
}
