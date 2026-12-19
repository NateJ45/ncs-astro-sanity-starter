// Safe to edit by hand
// =============================================================================
// The Studio's interface for this site (PORTS.md card 241)
// =============================================================================
// The ONE site-owned file for the interface in src/sanity/interface/ (which is PORTABLE and
// names no site). An empty object is a complete Studio: the menu comes from the tools and the
// desk, the tables, the editor cards and "Ready to publish" from the schema, the colors and type
// from brand/brand.config.json. Everything here is a choice on top of that.
//
// What can go in it: docs/agent/studio-interface.md. Four starting points to merge from:
// src/sanity/interface/looks.ts (?studio-look=quiet on localhost shows one without an edit).
//
// A fork makes this its own: its names for things, its order, its Home, its menu.
// =============================================================================
import type { StudioInterfaceConfig } from '../lib/studio-interface';
import { site } from '../data/site';

export const studioInterfaceConfig: StudioInterfaceConfig = {
  timeZone: site.timeZone,
  // Header.astro reads a page's "Show in the top menu" switch, so "Add to menu" turns it on.
  preview: { menu: 'switch' },
  content: {
    // The New menu, most used first.
    newItems: [
      { type: 'journalEntry', title: 'Journal post' }, // scaffold: journal
      { type: 'page', title: 'Page' },
      { type: 'announcement', title: 'Announcement' },
      { type: 'testimonial', title: 'Testimonial' }, // scaffold: testimonials
      { type: 'faqItem', title: 'Question' }, // scaffold: faq
    ],
  },
};
