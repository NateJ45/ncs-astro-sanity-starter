// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// The check on every slug field (PORTS.md card 245): `validation: addressRule()`.
//
// A new or changed address must be small letters, numbers and dashes. One that is already on
// the website and breaks that rule only warns: the page must still publish, and people have
// its link. scripts/lib/address-rule.test.mjs walks the schema and fails on a slug field
// without this.
import type { CustomValidator, RuleDef } from 'sanity';
import { addressOf, addressProblem } from '../lib/web-address.ts';

const API = { apiVersion: '2026-05-01' } as const;

export interface AddressRuleOptions {
  /** True where an empty address is fine (a category nobody links to). */
  optional?: boolean;
  /** Addresses the website itself uses (RESERVED_SLUGS). */
  reserved?: ReadonlySet<string>;
}

/** Is this the address the published copy already has? */
const alreadyLive: (
  value: unknown,
  context: Parameters<CustomValidator>[1],
) => Promise<boolean> = async (value, context) => {
  const id = String(context.document?._id ?? '')
    .replace(/^drafts\./, '')
    .replace(/^versions\.[^.]+\./, '');
  const field = String(context.path?.[0] ?? 'slug');
  if (!id) return false;
  try {
    const live = await context
      .getClient(API)
      .fetch<Record<string, unknown> | null>('*[_id == $id][0]', { id });
    return addressOf(live?.[field]) === addressOf(value);
  } catch {
    return false;
  }
};

export function addressRule(options: AddressRuleOptions = {}): (Rule: any) => RuleDef<any>[] {
  const refuse: CustomValidator<unknown> = async (value, context) => {
    const address = addressOf(value);
    if (!address) return options.optional ? true : 'Add a web address (click Generate).';
    if (options.reserved?.has(address))
      return `"${address}" is already used by a built-in page. Pick a different address.`;
    const problem = addressProblem(address);
    if (!problem || (await alreadyLive(value, context))) return true;
    return problem;
  };
  const warn: CustomValidator<unknown> = async (value, context) => {
    const problem = addressProblem(addressOf(value));
    if (!problem || !(await alreadyLive(value, context))) return true;
    return `This address works, but a tidier one is easier to share. ${problem}`;
  };
  return (Rule) => [
    options.optional ? Rule.custom(refuse) : Rule.required().custom(refuse),
    Rule.custom(warn).warning(),
  ];
}
