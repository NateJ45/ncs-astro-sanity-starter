// Safe to edit by hand
// =============================================================================
// mail-skin - how THIS site's email looks (PORTS.md card 234)
// =============================================================================
// Per site, on purpose: it is not one of the shared files, so a rebrand happens
// here and nowhere else. The shared mail files ask this object first and use
// their own plain look for anything it leaves out. Empty means the starter look.
//
//   document          every block email (newsletter, "please confirm", RSVP)
//   contact           the contact form's notification to the site owner
//   recipientConfirm  "confirm this address" for where form messages go
//   rsvpHost          the owner's "somebody is coming" email; rsvpHostLine its last line
//   when              how an event's date and time read (page and RSVP email)
//
// A skin's renderer must escape everything a visitor typed, and return a plain
// text twin. Keep imports relative with .ts endings and no '@/' aliases, so
// node --test can load the files that import this one.
// =============================================================================
import type { CleanSubmission, Notification } from './contact-submission.ts';
import type { HostNotice } from './mail-rsvp-host.ts';
import type { MailDocument } from './mail-template.ts';

export interface MailSkin {
  document?: (doc: MailDocument) => { html: string; text: string };
  contact?: (s: CleanSubmission, siteName: string) => Notification;
  recipientConfirm?: (opts: { siteName: string; keyName: string; link: string; days: number }) => {
    subject: string;
    text: string;
    html: string;
  };
  /** The email that tells the owner somebody is coming (card 253). */
  rsvpHost?: (n: HostNotice) => { html: string; text: string };
  /** The line at its foot: what to do with it, in this site's own voice. */
  rsvpHostLine?: string;
  /** The "when" line of an event, as Intl wrote it, restyled. Page and RSVP email both. */
  when?: (words: string) => string;
}

export const mailSkin: MailSkin = {};
