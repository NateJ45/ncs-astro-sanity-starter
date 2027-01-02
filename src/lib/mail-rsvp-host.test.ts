// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// The email that tells the site's owner somebody is coming (PORTS.md card 253),
// beside the visitor's confirmation in mail-rsvp.test.ts. Fake mailer only.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FORM_RECIPIENTS_DDL } from './form-recipients.ts';
import { MAIL_DDL } from './mail-db.ts';
import {
  familyName,
  HOST_LINE,
  hostAddress,
  hostNotice,
  defaultHostEmail,
  rsvpHostEmail,
  tellHost,
  visitDay,
  type TellHost,
} from './mail-rsvp-host.ts';
import { normalizeRsvpBlock, placeRsvp, type CleanRsvp, type RsvpEvent } from './mail-rsvp.ts';
import type { MailMessage, Mailer } from './mail-send.ts';
import { mailSkin } from './mail-skin.ts';
import { sqliteD1 } from './mail-sqlite.ts';

const TZ = 'America/New_York';
// Saturday, January 2, 2027, 10 in the morning in New York.
const NOW = Date.parse('2027-01-02T15:00:00Z');
const OPTS = { siteName: 'First Church', timeZone: TZ, now: NOW };

const ev = (over: Record<string, unknown> = {}) =>
  normalizeRsvpBlock(
    { _key: 'visit', eventName: 'Your first Sunday', maxParty: 12, ...over },
    'page-visit',
  ) as RsvpEvent;

const visitor: CleanRsvp = {
  name: 'Ann Smith',
  email: 'ann@example.org',
  partySize: 4,
  answers: [{ label: 'Which Sunday?', value: 'Next Sunday' }],
};

function fakeMailer(result: { ok: boolean; error?: string } = { ok: true }) {
  const sent: MailMessage[] = [];
  const mailer = {
    send: async (m: MailMessage) => (sent.push(m), result),
  } as unknown as Mailer;
  return { mailer, sent };
}

async function setup(over: Partial<TellHost> = {}, block: Record<string, unknown> = {}) {
  const db = sqliteD1(`${MAIL_DDL}\n${FORM_RECIPIENTS_DDL};`);
  const event = ev(block);
  const placed = await placeRsvp(db, event, visitor, NOW);
  assert.equal(placed.status, 'going');
  const deps: TellHost = {
    db,
    settings: { CONTACT_TO: 'office@example.org' },
    mailer: null,
    reason: null,
    ...OPTS,
    ...over,
  };
  const id = (placed as { id: number }).id;
  const row = () =>
    db
      .prepare('SELECT name, notify_error FROM rsvps WHERE id = ?')
      .bind(id)
      .first<{ name: string; notify_error: string | null }>();
  return { db, event, deps, id, row };
}

const confirm = (db: ReturnType<typeof sqliteD1>, key: string, email: string | null) =>
  db
    .prepare(
      `INSERT INTO form_recipient_addresses (recipient_key, email, pending_email, updated_at) VALUES (?, ?, ?, ?)`,
    )
    .bind(key, email, email ? null : 'waiting@example.org', '2027-01-01')
    .run();

describe('the day in the subject', () => {
  const answers = (value: string) => [{ label: 'Which Sunday?', value }];
  it('comes from the start time, or from "This Sunday" and "Next Sunday"', () => {
    assert.equal(
      visitDay(ev({ startsAt: '2027-01-10T16:00:00Z' }), [], NOW, TZ).short,
      'Sunday, January 10',
    );
    assert.equal(visitDay(ev(), answers('This Sunday'), NOW, TZ).short, 'Sunday, January 3');
    assert.equal(visitDay(ev(), answers('Next Sunday'), NOW, TZ).short, 'Sunday, January 10');
  });
  it('guesses no date when they do not say, or say it on Sunday afternoon', () => {
    assert.equal(visitDay(ev(), answers('Not sure yet'), NOW, TZ).short, '');
    const sunday = (hour: string) => Date.parse(`2027-01-03T${hour}:00:00Z`);
    assert.equal(
      visitDay(ev(), answers('This Sunday'), sunday('14'), TZ).short,
      'Sunday, January 3',
    );
    assert.equal(visitDay(ev(), answers('This Sunday'), sunday('20'), TZ).short, 'this Sunday');
  });
});

describe('the email to the owner', () => {
  it('says it all in the subject', () => {
    assert.equal(
      rsvpHostEmail(ev(), visitor, 'going', OPTS).subject,
      'Coming Sunday, January 10: Smith, 4 people',
    );
    assert.equal(
      rsvpHostEmail(ev(), { ...visitor, answers: [], partySize: 1 }, 'going', OPTS).subject,
      'Coming: Smith, 1 person (Your first Sunday)',
    );
    assert.equal(
      rsvpHostEmail(ev(), visitor, 'waitlist', OPTS).subject,
      'Waiting list, Sunday, January 10: Smith, 4 people',
    );
    assert.equal(familyName('The Smith family'), 'Smith');
    assert.equal(familyName('Sam Jones Jr.'), 'Jones');
    assert.equal(familyName('Ann'), 'Ann');
  });
  it('has who, how many, the day, the answers, going or waiting, and what to do', () => {
    const line = mailSkin.rsvpHostLine;
    mailSkin.rsvpHostLine = undefined;
    try {
      const mail = defaultHostEmail(hostNotice(ev(), visitor, 'going', OPTS));
      for (const words of [
        'Ann Smith is coming: 4 people, Sunday, January 10.',
        'ann@example.org',
        'Which Sunday?\nNext Sunday',
        'Status\nGoing',
        HOST_LINE,
      ]) {
        assert.ok(mail.text.includes(words), words);
      }
      assert.match(
        defaultHostEmail(hostNotice(ev(), visitor, 'waitlist', OPTS)).text,
        /waiting list for Your first Sunday[\s\S]*do not have a place yet/,
      );
    } finally {
      mailSkin.rsvpHostLine = line;
    }
  });
  it('escapes HTML in an answer and keeps all of a long list', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      label: `Question ${i + 1}`,
      value: i === 0 ? '<img src=x onerror=alert(1)>' : 'y'.repeat(1000),
    }));
    const mail = rsvpHostEmail(
      ev(),
      { ...visitor, name: '<b>Ann</b>\r\nBcc: Smith', answers: many },
      'going',
      OPTS,
    );
    assert.ok(!mail.html.includes('<img src=x'));
    assert.ok(!mail.html.includes('<b>Ann'));
    assert.ok(!/[\r\n]/.test(mail.subject));
    assert.match(mail.text, /Question 12/);
  });
});

describe('where it goes', () => {
  it('left empty, where the Contact page goes: the confirmed address, else the secret', async () => {
    const { db } = await setup();
    const settings = { CONTACT_TO: 'office@example.org' };
    assert.equal(await hostAddress('', db, settings), 'office@example.org');
    await confirm(db, 'contact', 'front-desk@example.org');
    assert.equal(await hostAddress('', db, settings), 'front-desk@example.org');
  });
  it('uses the chosen person only once their address is confirmed', async () => {
    const { db } = await setup();
    const settings = { CONTACT_TO: 'office@example.org' };
    await confirm(db, 'pastor', null);
    assert.equal(await hostAddress('pastor', db, settings), 'office@example.org');
    await db.prepare('DELETE FROM form_recipient_addresses').bind().run();
    await confirm(db, 'pastor', 'pastor@example.org');
    assert.equal(await hostAddress('pastor', db, settings), 'pastor@example.org');
  });
});

describe('telling the owner', () => {
  it('sends with Reply-To set to the visitor, going and waiting', async () => {
    const fake = fakeMailer();
    const { deps, event, id, row } = await setup({ mailer: fake.mailer });
    assert.equal(await tellHost(deps, event, visitor, 'going', id), null);
    assert.equal(await tellHost(deps, event, visitor, 'waitlist', id), null);
    assert.equal(fake.sent[0].to, 'office@example.org');
    assert.equal(fake.sent[0].replyTo, 'ann@example.org');
    assert.match(fake.sent[1].subject, /^Waiting list/);
    assert.equal((await row())?.notify_error, null);
  });
  it('records why when there is no provider, beside what is already there', async () => {
    const { db, deps, event, id, row } = await setup({ reason: 'no email provider set up' });
    await db.prepare('UPDATE rsvps SET notify_error = ?').bind('confirmation failed').run();
    await tellHost(deps, event, visitor, 'going', id);
    assert.equal(
      (await row())?.notify_error,
      'confirmation failed; owner not told: no email provider set up',
    );
  });
  it('records a failed send, a thrown send and a missing address, and never throws', async () => {
    const failed = await setup({ mailer: fakeMailer({ ok: false, error: 'bounced' }).mailer });
    await tellHost(failed.deps, failed.event, visitor, 'going', failed.id);
    assert.equal((await failed.row())?.notify_error, 'owner not told: bounced');
    assert.equal((await failed.row())?.name, 'Ann Smith');

    const thrown = await setup({
      mailer: { send: async () => Promise.reject(new Error('network')) } as unknown as Mailer,
    });
    assert.equal(await tellHost(thrown.deps, thrown.event, visitor, 'going', thrown.id), 'network');

    const fake = fakeMailer();
    const nowhere = await setup({ mailer: fake.mailer, settings: {} });
    assert.equal(
      await tellHost(nowhere.deps, nowhere.event, visitor, 'going', nowhere.id),
      'no address to send it to',
    );
    assert.equal(fake.sent.length, 0);
  });
});
