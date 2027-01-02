// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Foundation, edit with care (the words are safe to edit)
// =============================================================================
// mail-rsvp-host - tell the site's owner that somebody is coming (PORTS.md card 253)
// =============================================================================
// /api/rsvp/ stores a reply, emails the visitor, and then calls tellHost(). The
// email goes to the person the RSVP section names ("Who hears about replies"),
// or, left empty, to wherever the Contact page's messages go. Only a CONFIRMED
// Studio address or a Worker secret is ever used (form-recipients.ts, card 174).
//
// Reply-To is the visitor, so pressing Reply answers them. The subject is written
// for a phone's inbox list: "Coming Sunday, January 10: Smith, 4 people".
//
// It can never cost the visitor anything: the route runs it after the answer is
// on its way (waitUntil), nothing here throws, and a failure is added to the
// reply's notify_error, beside the confirmation's.
//
// A site's own words and look are in mail-skin.ts: rsvpHostLine (the line at the
// foot) and rsvpHost (the whole layout). Pure apart from what is passed in.
// =============================================================================
import { looksLikeEmail } from './contact-submission.ts';
import { confirmedAddresses, contactRecipient, recipientAddressFor } from './form-recipients.ts';
import type { D1Database } from './mail-db.ts';
import { whenWords, type CleanRsvp, type RsvpEvent } from './mail-rsvp.ts';
import type { Mailer } from './mail-send.ts';
import { mailSkin } from './mail-skin.ts';

/** The foot of the email on a site that has not written its own. */
export const HOST_LINE = 'Press Reply to answer them. A short note makes a good start.';
const WAITING_LINE = 'They do not have a place yet. Press Reply to tell them where things stand.';

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const RELATIVE_DAY = new RegExp(`^(this|next) (${DAYS.join('|')})$`, 'i');

const oneLine = (v: string) => v.replace(/\s+/g, ' ').trim();

const dayWords = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone,
  }).format(date);

export interface VisitDay {
  /** For the subject after "Coming": "Sunday, January 10", "this Sunday", or ''. */
  short: string;
  /** For the body: the date, with the start time or the visitor's own words. '' when unknown. */
  long: string;
}

/**
 * Which day they mean. The event's own start time when it has one. Otherwise an
 * answer such as "This Sunday" or "Next Sunday", turned into a date on the site's
 * clock. Asked on the day itself after noon, "this Sunday" could mean either, so
 * their words are kept and no date is guessed.
 */
export function visitDay(
  ev: RsvpEvent,
  answers: CleanRsvp['answers'],
  now: number,
  timeZone: string,
): VisitDay {
  if (ev.startsAt) {
    return {
      short: dayWords(new Date(ev.startsAt), timeZone),
      long: whenWords(ev.startsAt, timeZone),
    };
  }
  const said = answers.map((a) => RELATIVE_DAY.exec(a.value.trim())).find(Boolean);
  if (!said) return { short: '', long: '' };
  const which = said[1].toLowerCase();
  const day = said[2][0].toUpperCase() + said[2].slice(1).toLowerCase();
  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    hourCycle: 'h23',
    timeZone,
  }).formatToParts(new Date(now));
  const part = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  // Noon UTC of the site's own date, so adding days never crosses a clock change.
  const today = new Date(Date.UTC(part('year'), part('month') - 1, part('day'), 12));
  let ahead = (DAYS.indexOf(day.toLowerCase()) - today.getUTCDay() + 7) % 7;
  if (ahead === 0 && part('hour') >= 12) return { short: `${which} ${day}`, long: said[0] };
  if (which === 'next') ahead += 7;
  const date = dayWords(new Date(today.getTime() + ahead * 86_400_000), 'UTC');
  return { short: date, long: `${date} (they chose "${said[0]}")` };
}

/** The name a greeter listens for: "Ann Smith" and "The Smith family" are both "Smith". */
export function familyName(name: string): string {
  const clean = oneLine(name);
  const beforeComma = clean.split(',')[0];
  const words = beforeComma
    .replace(/^the\s+/i, '')
    .split(' ')
    .filter((w) => !/^(jr|sr|ii|iii|iv|family)\.?$/i.test(w));
  return (words.length ? words[words.length - 1] : clean).slice(0, 40);
}

const people = (n: number) => (n === 1 ? '1 person' : `${n} people`);

export interface HostNotice {
  siteName: string;
  subject: string;
  /** The line an inbox shows after the subject. */
  preheader: string;
  /** The visitor's full name. */
  name: string;
  email: string;
  /** "Ann Smith is coming: 4 people, Sunday, January 10." */
  summary: string;
  /** How many, the day, the event, going or waiting, then each question and answer. */
  fields: Array<{ label: string; value: string }>;
  /** What to do with it. */
  line: string;
  /** Where it came from. */
  source: string;
}

export function hostNotice(
  ev: RsvpEvent,
  v: CleanRsvp,
  status: 'going' | 'waitlist',
  opts: { siteName: string; timeZone: string; now: number },
): HostNotice {
  const day = visitDay(ev, v.answers, opts.now, opts.timeZone);
  const name = oneLine(v.name);
  const count = people(v.partySize);
  const who = `${familyName(name)}, ${count}`;
  const lead = status === 'going' ? 'Coming' : 'Waiting list';
  const subject = day.short
    ? `${lead}${status === 'going' ? ' ' : ', '}${day.short}: ${who}`
    : `${lead}: ${who} (${oneLine(ev.name)})`;
  const summary =
    status === 'going'
      ? `${name} is coming: ${count}${day.short ? `, ${day.short}` : ''}.`
      : `${name} is on the waiting list for ${oneLine(ev.name)}: ${count}.`;
  return {
    siteName: opts.siteName,
    subject: oneLine(subject),
    preheader: [count, day.short, oneLine(ev.name)].filter(Boolean).join(', '),
    name,
    email: v.email,
    summary,
    fields: [
      { label: 'How many', value: count },
      ...(day.long ? [{ label: 'When', value: day.long }] : []),
      { label: 'For', value: ev.name },
      { label: 'Status', value: status === 'going' ? 'Going' : 'Waiting list' },
      ...v.answers.map((a) => ({ label: a.label, value: a.value })),
    ],
    line: status === 'going' ? (mailSkin.rsvpHostLine ?? HOST_LINE) : WAITING_LINE,
    source: `Sent from the ${opts.siteName} website. The reply is also kept in the Studio, under RSVPs.`,
  };
}

const esc = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The starter's own look: the same plain one as the contact form's email to the owner. */
export function defaultHostEmail(n: HostNotice): { html: string; text: string } {
  const text = [
    n.summary,
    `Email: ${n.email}`,
    ...n.fields.map((f) => `${f.label}\n${f.value}`),
    n.line,
    n.source,
  ].join('\n\n');
  const html =
    `<p style="font-size:18px"><strong>${esc(n.summary)}</strong></p>` +
    `<p><a href="mailto:${esc(n.email)}">${esc(n.email)}</a></p>` +
    `<hr>` +
    n.fields
      .map(
        (f) =>
          `<p><strong>${esc(f.label)}</strong><br><span style="white-space:pre-wrap">${esc(f.value)}</span></p>`,
      )
      .join('') +
    `<hr>` +
    `<p style="font-size:16px">${esc(n.line)}</p>` +
    `<p style="color:#666;font-size:12px">${esc(n.source)}</p>`;
  return { html, text };
}

export function rsvpHostEmail(
  ev: RsvpEvent,
  v: CleanRsvp,
  status: 'going' | 'waitlist',
  opts: { siteName: string; timeZone: string; now: number },
): { subject: string; html: string; text: string } {
  const notice = hostNotice(ev, v, status, opts);
  return { subject: notice.subject, ...(mailSkin.rsvpHost?.(notice) ?? defaultHostEmail(notice)) };
}

/** The FORM_RECIPIENTS secret (JSON of key to address), read as the forms read it. */
function secretRecipients(json: string | undefined): Record<string, string> {
  try {
    const parsed = JSON.parse(json || '{}') as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(parsed ?? {}).filter(
        (e): e is [string, string] => typeof e[1] === 'string' && looksLikeEmail(e[1]),
      ),
    );
  } catch {
    return {};
  }
}

export interface HostSettings {
  CONTACT_TO?: string;
  FORM_RECIPIENTS?: string;
}

/** Where this section's replies go, or null when there is nowhere. */
export async function hostAddress(
  recipient: string,
  db: D1Database,
  settings: HostSettings,
): Promise<string | null> {
  if (!recipient) return contactRecipient(db, settings.CONTACT_TO);
  return recipientAddressFor(
    recipient,
    await confirmedAddresses(db),
    secretRecipients(settings.FORM_RECIPIENTS),
    settings.CONTACT_TO,
  );
}

export interface TellHost {
  db: D1Database;
  settings: HostSettings;
  mailer: Mailer | null;
  /** Why there is no mailer. */
  reason: string | null;
  siteName: string;
  timeZone: string;
  now: number;
}

/**
 * Email the owner about a stored reply. Never throws. Returns null when it was
 * sent, else why not, which is also added to the reply's row.
 */
export async function tellHost(
  deps: TellHost,
  ev: RsvpEvent,
  v: CleanRsvp,
  status: 'going' | 'waitlist',
  rowId: number,
): Promise<string | null> {
  let failure: string | null;
  try {
    const to = await hostAddress(ev.recipient ?? '', deps.db, deps.settings);
    if (!deps.mailer) failure = deps.reason ?? 'no email provider';
    else if (!to) failure = 'no address to send it to';
    else {
      const r = await deps.mailer.send({
        to,
        fromName: `${deps.siteName} website`,
        replyTo: v.email,
        ...rsvpHostEmail(ev, v, status, deps),
      });
      failure = r.ok ? null : (r.error ?? 'send failed');
    }
  } catch (err) {
    failure = err instanceof Error ? err.message : 'could not send';
  }
  if (!failure) return null;
  console.error('[rsvp] the owner was not told:', failure);
  const note = `owner not told: ${failure}`;
  try {
    await deps.db
      .prepare(
        `UPDATE rsvps SET notify_error = CASE WHEN notify_error IS NULL THEN ? ELSE notify_error || '; ' || ? END WHERE id = ?`,
      )
      .bind(note, note, rowId)
      .run();
  } catch (err) {
    console.error('[rsvp] could not record that:', err);
  }
  return failure;
}
