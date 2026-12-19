// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// "What do you want to start from?": a type's templates, wherever something new is made
// =============================================================================
// Sanity asks this from its own + button. The interface has other ways in (New, a table's
// button, the overview, Home, the palette), so they all go through here:
//
//   useStartLink()   like the kit's useStudioLink(), but a plain { create: type } asks first
//                    when the type has more than one starting point
//   useStartNew()    the same for a button that has no address
//   <StartFrom />    the window itself, drawn once by the shell
//
// The choices are the site's own: schema.templates, trimmed by document.newDocumentOptions,
// exactly as Sanity's + button reads them. A type with one starting point opens at once.
// Docs: docs/agent/studio-interface.md.
// =============================================================================

import { useCallback, useEffect, useState } from 'react';
import { useSchema, useWorkspace } from 'sanity';
import { Dialog } from '@sanity/ui';
import type { StudioTarget } from '../../../lib/studio-kit';
import { useStudioLink } from '../../kit/shared';

const ASK_EVENT = 'ncs-studio-start-from';

/** The starting points the site offers for a type, as Sanity's own + button lists them. */
function useChoices() {
  const { document } = useWorkspace();
  return useCallback(
    (type: string) =>
      document
        .resolveNewDocumentOptions({ type: 'structure', schemaType: type })
        .filter((o) => o.schemaType === type && !Object.keys(o.parameters ?? {}).length),
    [document],
  );
}

type LinkEvent = { preventDefault: () => void; metaKey?: boolean; ctrlKey?: boolean };

export function useStartLink() {
  const linkTo = useStudioLink();
  const choices = useChoices();
  return useCallback(
    (target: StudioTarget) => {
      const link = linkTo(target);
      if (!('create' in target) || target.template) return link;
      const found = choices(target.create);
      if (found.length === 1) return linkTo({ ...target, template: found[0].templateId });
      if (found.length === 0) return link;
      return {
        href: link.href,
        onClick: (event: LinkEvent) => {
          if (event.metaKey || event.ctrlKey) return;
          event.preventDefault();
          // After the menu that was pressed has closed and handed focus back.
          window.setTimeout(
            () => window.dispatchEvent(new CustomEvent(ASK_EVENT, { detail: target.create })),
            0,
          );
        },
      };
    },
    [linkTo, choices],
  );
}

export function useStartNew() {
  const linkTo = useStartLink();
  return useCallback(
    (type: string) => linkTo({ create: type }).onClick({ preventDefault: () => {} }),
    [linkTo],
  );
}

export function StartFrom() {
  const [type, setType] = useState<string | null>(null);
  const linkTo = useStudioLink();
  const choices = useChoices();
  const schema = useSchema();
  const close = useCallback(() => setType(null), []);
  useEffect(() => {
    const ask = (e: Event) => setType((e as CustomEvent<string>).detail);
    window.addEventListener(ASK_EVENT, ask);
    return () => window.removeEventListener(ASK_EVENT, ask);
  }, []);
  if (!type) return null;
  return (
    <Dialog
      id="si-start-from"
      header={`New ${(schema.get(type)?.title ?? type).toLowerCase()}: start from`}
      onClose={close}
      onClickOutside={close}
      width={1}
    >
      <ul className="ash-start">
        {choices(type).map((o) => {
          const link = linkTo({ create: type, template: o.templateId });
          return (
            <li key={o.id}>
              <a
                href={link.href}
                onClick={(e) => {
                  link.onClick(e);
                  close();
                }}
              >
                <strong>{o.title}</strong>
                {o.description ? <span>{o.description}</span> : null}
              </a>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
