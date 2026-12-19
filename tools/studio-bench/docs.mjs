// PORTABLE: canonical copy - ncs-astro-sanity-starter is the library of record for this file
// Safe to edit by hand
// Sample documents for the bench, when a site has no ci/sanity-snapshot.ndjson.gz. Made up, and
// only as many as it takes to see each screen with something in it. Dates move with today.
const day = (n) => new Date(Date.now() + n * 86400000).toISOString();
const text = (key, words) => ({
  _type: 'block',
  _key: key,
  style: 'normal',
  markDefs: [],
  children: [{ _type: 'span', _key: 's', text: words, marks: [] }],
});
const doc = (_id, _type, edited, rest) => ({
  _id,
  _type,
  _rev: `r-${_id}`,
  _createdAt: day(-200),
  _updatedAt: day(edited),
  ...rest,
});
const slug = (current) => ({ _type: 'slug', current });
const sections = [
  { _key: 'a', _type: 'heroSection', headline: 'Built with care', subhead: 'A sample page.' },
  { _key: 'b', _type: 'richTextSection', heading: 'How we work', body: [text('t', 'Words.')] },
  { _key: 'c', _type: 'gallerySection', heading: 'Recent photos' },
  { _key: 'd', _type: 'accordionSection', heading: 'Common questions' },
  { _key: 'e', _type: 'ctaBandSection', heading: 'Get in touch' },
];

export const BENCH_DOCS = [
  doc('siteSettings', 'siteSettings', -30, { title: 'Sample site' }),
  doc('businessInfo', 'businessInfo', -60, {}),
  doc('homePage', 'homePage', -2, { seoTitle: 'Sample site', pageBuilder: sections }),
  doc('aboutPage', 'aboutPage', -420, { pageBuilder: sections.slice(0, 2) }),
  doc('contactPage', 'contactPage', -80, { seoTitle: 'Contact' }),
  doc('privacyPage', 'privacyPage', -500, {}),
  doc('page-visit', 'page', -5, {
    title: 'Visit us',
    slug: slug('visit'),
    addToMainNav: true,
    seoDescription: 'Where we are and when we are open.',
    pageBuilder: sections,
  }),
  doc('drafts.page-visit', 'page', -0.1, {
    title: 'Visit us',
    slug: slug('visit'),
    addToMainNav: true,
    pageBuilder: [...sections, { _key: 'f', _type: 'mapSection', heading: 'Find us' }],
  }),
  doc('drafts.page-summer', 'page', -1, { title: 'Summer program', pageBuilder: [] }),
  doc('page-old', 'page', -700, { title: 'Last year', slug: slug('last-year'), archived: true }),
  ...[
    ['Notes from the workshop', -3, true],
    ['Five questions people ask', -12, false],
    ['What we learned this year', -45, false],
    ['A day on site', -90, false],
    ['Choosing the right size', -160, false],
  ].map(([title, when, featured], i) =>
    doc(`post-${i}`, 'journalEntry', when, {
      title,
      slug: slug(title.toLowerCase().replace(/\W+/g, '-')),
      excerpt: 'A short summary of the post, as it shows in the list.',
      author: 'Ann Harness',
      publishedAt: day(when),
      featured,
      body: [text('p', 'The first paragraph of the post.')],
    }),
  ),
  doc('drafts.post-9', 'journalEntry', -0.3, { title: 'An unfinished post' }),
  doc('cat-1', 'journalCategory', -300, { title: 'News', slug: slug('news') }),
  doc('t-1', 'testimonial', -20, { quote: 'They did what they said.', attribution: 'A customer' }),
  doc('t-2', 'testimonial', -400, { quote: 'Easy to work with.', attribution: 'Another customer' }),
  doc('q-1', 'faqItem', -50, { question: 'How long does it take?' }),
  doc('q-2', 'faqItem', -50, { question: 'What does it cost?' }),
  doc('n-1', 'announcement', -4, {
    internalTitle: 'Holiday hours',
    message: 'We close early this week.',
    enabled: true,
    startDate: day(-3).slice(0, 10),
    endDate: day(6).slice(0, 10),
  }),
  doc('n-2', 'announcement', -60, {
    internalTitle: 'Open day',
    message: 'Thank you for coming.',
    enabled: true,
    startDate: day(-70).slice(0, 10),
    endDate: day(-40).slice(0, 10),
  }),
];
