// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// =============================================================================
// studio-field-text - field labels and help text in the Studio's own type and inks
// =============================================================================
// Sanity draws field labels, group labels and help text with a second copy of its
// UI package (inside @sanity/sdk-react). That copy does not read the Studio theme:
// its fonts, sizes and greys are CSS variables on :root, so a 13px grey Inter label
// sat over an 18px box in the brand's font. This sets those variables.
//
// Its stylesheet is in a CSS layer, so plain rules win wherever they load. The inks
// stay light-dark() pairs, because that is how the package follows Light and Dark,
// including inside a bar that is dark in both.
//
// It is an alpha package. studio-field-text.test.ts reads the installed stylesheet
// and fails if a name used here is gone, so a Sanity upgrade cannot undo this unseen.
// =============================================================================

/** The package's own sizes, in pixels, smallest first. */
export const BODY_SIZES = [10, 13, 15, 18, 21];
export const HEADING_SIZES = [13, 16, 21, 27, 33, 38];
export const EYEBROW_SIZES = [8.1, 9.5, 10.8, 12.25, 13.6, 15];
const FORM_SIZES = [13, 15];

export interface FieldTextInks {
  ink: string;
  muted: string;
}

const sized = (n: number, scale: number) => (scale === 1 ? n : Math.round(n * scale));

/** The stylesheet. Fonts come from --si-body and --si-display (interface/ui/vars.ts). */
export function fieldTextCss(light: FieldTextInks, dark: FieldTextInks, scale = 1): string {
  const font = (name: string, sizes: number[], height: number, face: string, by: number) =>
    sizes
      .map((n, i) => `--sui-${name}-${i}:400 ${sized(n, by)}px/${height} var(${face});`)
      .join('');
  const inks =
    `--sui-foreground-high:light-dark(${light.ink},${dark.ink});` +
    `--sui-foreground-low:light-dark(${light.muted},${dark.muted});`;
  // The package trims the space above and below each line by a fixed pixel count per size.
  // Larger text needs more; in em it follows the size, at every screen width.
  const trims =
    scale === 1
      ? ''
      : `[class*="sui-text-body"]{--sui-trim:-.386em}[class*="sui-text-eyebrow"]{--sui-trim:-.25em}\n`;
  return (
    `:root{--sui-sans:var(--si-body);${inks}` +
    font('body', BODY_SIZES, 1.5, '--si-body', scale) +
    font('eyebrow', EYEBROW_SIZES, 1.15, '--si-body', scale) +
    // Headings keep their size, as they do in the Studio theme under type.scale.
    font('heading', HEADING_SIZES, 1.25, '--si-display', 1) +
    FORM_SIZES.map(
      (n, i) => `--sui-form-element-text-${i + 1}:400 ${sized(n, scale)}px/1.15 var(--si-body);`,
    ).join('') +
    `}\n` +
    // The two plain tones set the inks again on the element; red, amber and green keep theirs.
    `.sui-tone-default,.sui-tone-neutral{${inks}}\n` +
    // Never a weight the display font does not have.
    `[class*="sui-text-heading"]{font-weight:var(--si-heading-weight)}\n${trims}`
  );
}
