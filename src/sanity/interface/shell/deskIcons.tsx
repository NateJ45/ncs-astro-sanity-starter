// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care
// =============================================================================
// Line icons for Content's rows, the menu, the palette and the tables
// =============================================================================
// One family (@sanity/icons) for every navigation row. A site names its own types'
// icons in its config (content.icons, by document type or desk id); a type nobody
// named gets a plain page. The illustrated document icons (brandIcons.tsx) are not
// touched by this.
//
// Each icon is imported from its own path: the package root exports none of them.
// =============================================================================

import type { ComponentType } from 'react';
import { BellIcon } from '@sanity/icons/Bell';
import { BlockElementIcon } from '@sanity/icons/BlockElement';
import { BookIcon } from '@sanity/icons/Book';
import { CalendarIcon } from '@sanity/icons/Calendar';
import { CogIcon } from '@sanity/icons/Cog';
import { ColorWheelIcon } from '@sanity/icons/ColorWheel';
import { CommentIcon } from '@sanity/icons/Comment';
import { DocumentTextIcon } from '@sanity/icons/DocumentText';
import { DocumentsIcon } from '@sanity/icons/Documents';
import { DownloadIcon } from '@sanity/icons/Download';
import { EditIcon } from '@sanity/icons/Edit';
import { EnvelopeIcon } from '@sanity/icons/Envelope';
import { FolderIcon } from '@sanity/icons/Folder';
import { HelpCircleIcon } from '@sanity/icons/HelpCircle';
import { HomeIcon } from '@sanity/icons/Home';
import { InboxIcon } from '@sanity/icons/Inbox';
import { InfoOutlineIcon } from '@sanity/icons/InfoOutline';
import { LinkIcon } from '@sanity/icons/Link';
import { LockIcon } from '@sanity/icons/Lock';
import { BasketIcon } from '@sanity/icons/Basket';
import { PinIcon } from '@sanity/icons/Pin';
import { StarIcon } from '@sanity/icons/Star';
import { ImagesIcon } from '@sanity/icons/Images';
import { StackIcon } from '@sanity/icons/Stack';
import { TagIcon } from '@sanity/icons/Tag';
import { TransferIcon } from '@sanity/icons/Transfer';
import { TrashIcon } from '@sanity/icons/Trash';
import { UserIcon } from '@sanity/icons/User';
import { UsersIcon } from '@sanity/icons/Users';
import type { BrandIcon } from '../../brandIcons';
import { ui } from '../../../lib/studio-interface';

type Icon = ComponentType;

/** Desk folders and screens, by their usual ids. */
const PANE_LINE: Record<string, Icon> = {
  overview: StackIcon,
  pages: DocumentsIcon,
  content: InboxIcon,
  journal: EditIcon,
  'help-and-guide': BookIcon,
  'start-here': BookIcon,
  trash: TrashIcon,
  brandKit: ColorWheelIcon,
};

/** The family's document types. */
const TYPE_LINE: Record<string, Icon> = {
  siteSettings: CogIcon,
  businessInfo: PinIcon,
  homePage: HomeIcon,
  aboutPage: InfoOutlineIcon,
  page: DocumentTextIcon,
  privatePage: LockIcon,
  sectionPreset: BlockElementIcon,
  redirect: TransferIcon,
  shortLink: LinkIcon,
  faqCategory: FolderIcon,
  faqItem: HelpCircleIcon,
  announcement: BellIcon,
  popup: CommentIcon,
  form: EnvelopeIcon,
  newsletter: EnvelopeIcon,
  event: CalendarIcon,
  person: UserIcon,
  personGroup: UsersIcon,
  testimonial: StarIcon,
  service: BasketIcon,
  project: ImagesIcon,
  gallery: ImagesIcon,
  libraryDocument: DownloadIcon,
  download: DownloadIcon,
  journalEntry: EditIcon,
  journalCategory: TagIcon,
};

/** The line icon for a document type. */
export function deskTypeIcon(type: string): BrandIcon {
  return (ui().content?.icons?.[type] ?? TYPE_LINE[type] ?? DocumentTextIcon) as BrandIcon;
}

/** The line icon for a desk row: the site's own, its folder's, else its document type's. */
export function deskPaneIcon(pane: string, type?: string): BrandIcon {
  const own = ui().content?.icons?.[pane] ?? PANE_LINE[pane];
  return own ? (own as BrandIcon) : type ? deskTypeIcon(type) : (FolderIcon as BrandIcon);
}
