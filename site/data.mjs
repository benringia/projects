import { WRITEUP } from './writeup.mjs';
import { readFileSync } from 'node:fs';
import { parseContact } from './contact.mjs';

// How many tests the suite runs: build.mjs counts them (tools/count-tests.mjs) and writes site/test-count.json.
const testCount = JSON.parse(readFileSync(new URL('./test-count.json', import.meta.url), 'utf8')).tests;
if (!Number.isInteger(testCount) || testCount < 0) throw new Error('site/test-count.json must be { "tests": <whole number> }; run node build.mjs');
export const TEST_COUNT = testCount;

export const SITE = {
  name: 'Ben Clauser Ringia',
  base: 'https://benringia.github.io/projects/',
  email: parseContact(readFileSync(new URL('./contact.json', import.meta.url), 'utf8')).email,
  linkedin: 'https://www.linkedin.com/in/benringia/',
  github: 'https://github.com/benringia',
  code: 'https://github.com/benringia/projects',
  behance: 'https://www.behance.net/maxmaaxx',
  updated: '2026-12-29',
};

// The five pages. A headline is two halves: the hero shows the first above its cards and the second below them.
export const ROLES = [
  {
    id: 'all',
    label: 'A bit of everything',
    tab: 'All',
    title: 'Ben Clauser Ringia: frontend developer for AI automation, motion pages, Shopify and HTML email',
    description: 'Remote frontend developer with 9+ years. AI automation, GSAP motion pages, Shopify themes, HTML emails for Mailchimp and Klaviyo, and web tools and a Roblox game built with Claude Code.',
    headline: ['I build pages', 'and automations.'],
    also: null,
    featured: ['triage', 'game', 'foofash', 'landing', 'kiln'],
    skill: null,
    moreThan: null,
    see: null,
  },
  {
    id: 'motion',
    label: 'Motion pages',
    tab: 'Motion',
    title: 'Ben Clauser Ringia: motion pages with GSAP',
    description: 'Scroll-driven pages in GSAP, with a calm version for anyone who turns motion off, from a frontend developer who also builds Shopify themes, HTML emails, AI automation and tools with Claude Code.',
    headline: ['I make', 'pages move.'],
    also: 'I also build Shopify themes, HTML emails, AI automation and tools with Claude Code.',
    featured: ['landing', 'game'],
    skill: 'motion pages',
    moreThan: 'More than motion',
    see: 'See the motion work',
  },
  {
    id: 'shopify',
    label: 'Shopify stores',
    tab: 'Shopify',
    title: 'Ben Clauser Ringia: Shopify theme developer',
    description: 'Shopify themes written from scratch in Liquid, and client stores on Siteglide, from a frontend developer who also builds motion pages, HTML emails, AI automation and tools with Claude Code.',
    headline: ['I write', 'Shopify themes.'],
    also: 'I also build motion pages, HTML emails, AI automation and tools with Claude Code.',
    featured: ['foofash', 'devStore', 'testemp'],
    skill: 'Shopify themes',
    moreThan: 'More than Shopify',
    see: 'See the Shopify work',
  },
  {
    id: 'email',
    label: 'HTML emails',
    tab: 'Email',
    title: 'Ben Clauser Ringia: HTML email developer',
    description: 'HTML emails that survive Outlook and dark mode, from a frontend developer who also builds Shopify themes, motion pages, AI automation and tools with Claude Code.',
    headline: ['I hand-code', 'HTML emails.'],
    also: 'I also build motion pages, Shopify themes, AI automation and tools with Claude Code.',
    featured: ['kiln', 'ompEmail'],
    skill: 'HTML emails',
    moreThan: 'More than email',
    see: 'See the email work',
  },
  {
    id: 'ai',
    label: 'AI and games',
    tab: 'AI and games',
    title: 'Ben Clauser Ringia: web tools and a Roblox game built with Claude Code',
    description: 'A Roblox game and web tools built with Claude Code and checked with tests, from a frontend developer who also builds motion pages, Shopify themes, HTML emails and AI automation.',
    headline: ['I build', 'with Claude Code.'],
    also: 'I also build motion pages, Shopify themes, HTML emails and AI automation.',
    featured: ['kyc', 'game', 'fish', 'ilivfit'],
    skill: 'Claude Code',
    moreThan: 'More than AI and games',
    see: 'See the AI and game work',
  },
  {
    id: 'automation',
    label: 'AI automation',
    tab: 'AI automation',
    title: 'Ben Clauser Ringia: AI automation that a person approves',
    description: 'AI automation that sorts email and drafts replies for a person to approve, from a frontend developer who also builds motion pages, Shopify themes, HTML emails and tools with Claude Code.',
    headline: ['I automate', 'work with AI.'],
    also: 'I also build motion pages, Shopify themes, HTML emails and tools with Claude Code.',
    featured: ['triage'],
    skill: 'AI automation',
    moreThan: 'More than automation',
    see: 'See the automation work',
  },
];

export const PROJECTS = {
  kyc: {
    hue: 'ai',
    kind: 'KYC onboarding demo in React',
    short: 'React app',
    name: 'Filigrane, a KYC onboarding demo',
    summary: 'The frontend of a made-up European identity-verification product. A person or a business applies step by step, a mock API in the browser answers, and the status page stamps the result like a passport.',
    facts: [
      '925 automated tests, accessibility checked with axe',
      'The mock API runs in the browser: nothing leaves the device',
      'The save button becomes its own thin progress bar',
    ],
    part: 'Idea, design and code, with Claude Code',
    builtWith: 'React, TypeScript, Zod, TanStack Query, MSW, Playwright',
    links: [
      { label: 'Open the demo', href: 'https://benringia.github.io/kyc-onboarding-demo/', icon: 'external' },
      { label: 'Code', href: 'https://github.com/benringia/kyc-onboarding-demo', icon: 'code' },
    ],
    note: null,
    line: 'KYC onboarding in React and TypeScript, with a mock API in the browser.',
    picture: {
      scene: 'kyc', live: 'tour',
      alt: "The Filigrane KYC demo's details form on a computer and a phone.",
    },
  },
  landing: {
    hue: 'motion',
    kind: 'Motion landing page',
    short: 'Motion page',
    name: 'One More Pack, the landing page',
    summary: "Drag the strip to rip a pack with the game's real odds, then scroll your card through the shop, a summon and a boss fight. A second page breaks down every animation's timing and ease.",
    facts: [
      'Largest paint at 0.38 s on a computer, 241 KB on a slow phone',
      'A calm version for anyone who turns motion off',
      '159 automated tests',
    ],
    part: 'Idea, design, motion and code, with Claude Code',
    builtWith: 'GSAP, ScrollTrigger, SplitText, Flip, View Transitions',
    links: [
      { label: 'Open the page', href: 'https://benringia.github.io/one-more-pack-landing/', icon: 'external' },
      { label: 'How it moves', href: 'https://benringia.github.io/one-more-pack-landing/how-it-moves.html', icon: 'external' },
      { label: 'Code', href: 'https://github.com/benringia/one-more-pack-landing', icon: 'code' },
    ],
    note: null,
    line: "Rip a pack with the game's real odds, then scroll your card through a summon and a boss fight.",
    picture: {
      scene: 'landing', live: 'clip',
      alt: 'The One More Pack landing page on a computer and a phone: a pack on a shop counter at night under the headline One more pack.',
    },
  },
  kiln: {
    hue: 'email',
    kind: 'HTML email for Klaviyo',
    short: 'HTML email',
    name: 'Kiln & Tide, Black Friday early access',
    summary: 'An editorial sale email for a made-up ceramics studio, with live text over a photo hero, a product grid that stays two-up on phones and a discount-code box.',
    facts: [
      'Outlook gets the photo hero through VML',
      'Its own dark mode colours and a dark image swap',
      'Under 30 KB (Gmail clips emails over 102 KB)',
    ],
    part: 'Design and code, for a made-up brand with Unsplash photos',
    builtWith: 'HTML tables, inline CSS, VML, Klaviyo tags',
    links: [
      { label: 'Open the email', href: 'https://benringia.github.io/kiln-and-tide-email/', icon: 'external' },
      { label: 'Code', href: 'https://github.com/benringia/kiln-and-tide-email', icon: 'code' },
    ],
    note: null,
    line: 'A Klaviyo sale email with an Outlook-safe photo hero and its own dark mode.',
    picture: {
      scene: 'kiln-and-tide', live: 'tour',
      alt: 'The Kiln and Tide sale email in light mode on a computer and in dark mode on a phone.',
    },
  },
  ompEmail: {
    hue: 'email',
    kind: 'HTML email for Mailchimp',
    short: 'HTML email',
    name: 'One More Pack, the monthly update',
    summary: "A 600px email for my game's players, with columns that stack on phones, Outlook-safe buttons and merge tags that fall back when a name is missing.",
    facts: [
      'Its pictures swap in dark mode',
      'UTM tags on every link, alt text on every picture',
    ],
    part: 'Words, design and code, for my own game',
    builtWith: 'HTML tables, inline CSS, Mailchimp merge tags',
    links: [
      { label: 'Open the email', href: 'https://benringia.github.io/one-more-pack-email/', icon: 'external' },
      { label: 'Code', href: 'https://github.com/benringia/one-more-pack-email', icon: 'code' },
    ],
    note: null,
    line: "A Mailchimp email for my game's players, with dark-mode pictures and Outlook-safe buttons.",
    picture: {
      scene: 'one-more-pack-email', live: 'tour',
      alt: 'The One More Pack update email in light mode on a computer and in dark mode on a phone.',
    },
  },
  foofash: {
    hue: 'shopify',
    kind: 'Custom Shopify theme',
    short: 'Shopify theme',
    name: 'Foofash, a pet store and vet clinic',
    summary: 'A Shopify theme I wrote from scratch for a shop that sells pet accessories and offers vet services, with Liquid sections, a cart drawer and upsells.',
    facts: [
      'Sticky add-to-cart, a cart drawer and upsells',
      'Product and collection pages tuned for phones',
    ],
    part: 'The whole theme, from an empty folder',
    builtWith: 'Liquid, JavaScript, Tailwind CSS, Vite, Claude Code',
    links: [
      { label: 'Open the store', href: 'https://foofash-wtvxabrx.myshopify.com/', icon: 'bag' },
    ],
    note: 'Store password: ben123',
    line: 'A Shopify theme written from scratch: Liquid sections, a cart drawer and upsells.',
    picture: {
      scene: 'foofash', live: 'tour',
      alt: "The Foofash store's home page on a computer and a phone: Happy Paws, Healthy Hearts, with a dog holding a rubber duck.",
    },
  },
  devStore: {
    hue: 'shopify',
    kind: 'Shopify theme from scratch',
    short: 'Shopify theme',
    name: 'Ben Dev Store',
    summary: 'A second Shopify theme from an empty folder. Alpine.js runs its cart and menus.',
    facts: [],
    part: 'All of it, as a practice theme',
    builtWith: 'Liquid, Tailwind CSS, Alpine.js',
    links: [
      { label: 'Code', href: 'https://github.com/benringia/ben-store-shopify-v2', icon: 'code' },
    ],
    note: null,
    line: 'A second Shopify theme from an empty folder, with an Alpine.js cart and menus.',
    picture: {
      src: 'img/ben-dev-store.webp', width: 1200, height: 622,
      alt: 'Ben Dev Store, a Shopify theme, on a laptop and a phone.',
      small: { src: 'img/ben-dev-store-s.webp', width: 640, height: 332 },
      live: 'tilt',
    },
  },
  testemp: {
    hue: 'shopify',
    kind: 'Client store on Siteglide',
    short: 'Client store',
    name: 'Testemp',
    summary: "A UK client's store with its own login and registration.",
    facts: [],
    part: 'Developer at Website Success, 2023 to 2025',
    builtWith: 'Siteglide, Liquid, Tailwind CSS, JavaScript',
    links: [
      { label: 'Open the site', href: 'https://www.testemp.co.uk/', icon: 'external' },
    ],
    note: null,
    line: "A UK client's store with its own login and registration.",
    picture: {
      scene: 'testemp', live: 'tour',
      alt: 'The Testemp store on a computer and a phone: temperature sensors and instrumentation made in the UK, with a coiled sensor cable.',
    },
  },
  game: {
    hue: 'ai',
    kind: 'Roblox game',
    short: 'Roblox game',
    name: 'One More Pack',
    summary: 'A live Roblox game I designed and built alone. You run a card shop, rip packs, summon your cards as creatures and fight seven bosses.',
    facts: [
      '2,700+ automated tests',
      'Pack openings, sword moves and creature walks, animated in code and Blender',
      'Bosses balanced with a battle simulator',
    ],
    part: 'Solo, from design to launch. Claude Code writes most of the Luau; I decide and review.',
    builtWith: 'Luau, Rojo, Blender, Meshy, Claude Code',
    links: [
      { label: 'Play on Roblox', href: 'https://www.roblox.com/games/75599593337434', icon: 'play' },
    ],
    note: null,
    line: 'A live Roblox game with seven bosses and 2,700+ tests, built with Claude Code.',
    picture: {
      src: 'img/one-more-pack.webp', width: 1000, height: 562,
      alt: 'One More Pack: two shop dogs peek over a fan of creature cards.',
      small: { src: 'img/one-more-pack-s.webp', width: 640, height: 360 },
      live: 'clip', clip: 'video/one-more-pack.mp4',
    },
  },
  fish: {
    hue: 'ai',
    kind: 'AI tool with its own backend',
    short: 'AI tool',
    name: 'Fish, an AI workflow engine',
    summary: 'Fish runs multi-step AI pipelines (generate, debug, refactor, explain), streams the output as it arrives and validates what comes back.',
    facts: [],
    part: 'All of it, front end and back end',
    builtWith: 'Node.js, Express, Vercel, Railway',
    links: [
      { label: 'Open the app', href: 'https://workflow-automation-bot.vercel.app/', icon: 'external' },
    ],
    note: null,
    line: 'Multi-step AI pipelines with live streaming output, on a Node.js and Express backend.',
    picture: {
      scene: 'fish', live: 'views',
      alt: "Fish's workflow builder on a computer and a phone: a box for the task and four steps, Generate Feature, Debug, Refactor and Explain Code.",
    },
  },
  triage: {
    hue: 'automation',
    kind: 'AI inbox bot with a dashboard',
    short: 'AI tool',
    name: 'Inbox Triage, an AI email assistant',
    summary: "An AI sorts a small shop's inbox and drafts the replies, and a person approves each one before anything goes out. The demo runs on made-up emails for a made-up ceramics shop.",
    facts: [
      'A reply that mentions a discount or refund is flagged first',
      'On 52 test emails the local model got 42 right, plain keyword rules 28',
      '162 automated tests',
    ],
    part: 'Idea, design and code, with Claude Code',
    builtWith: 'TypeScript, Node.js, n8n, Ollama, Supabase, Vue 3',
    links: [
      { label: 'Open the demo', href: 'https://benringia.github.io/inbox-triage/', icon: 'external' },
      { label: 'Code', href: 'https://github.com/benringia/inbox-triage', icon: 'code' },
    ],
    writeup: WRITEUP.path,
    note: null,
    line: 'An AI sorts emails and drafts replies, and a person approves every one.',
    picture: {
      scene: 'inbox-triage', live: 'views',
      alt: "Inbox Triage on a computer and a phone: a customer's email, and the AI's reply waiting for approval with its discount promise highlighted.",
    },
  },
  ilivfit: {
    hue: 'ai',
    kind: 'Client platform',
    short: 'Client platform',
    name: 'iLivFit Hub',
    summary: 'A fitness platform on GoHighLevel with custom code: trainer and gym listings, search, maps and events.',
    facts: [],
    part: 'Its developer, May to August 2026',
    builtWith: 'GoHighLevel, JavaScript, Claude Code',
    links: [
      { label: 'Open the site', href: 'https://ilivfit.com/ilf-platform-hub', icon: 'external' },
    ],
    note: null,
    line: 'A fitness platform on GoHighLevel: trainer and gym listings, search, maps and events.',
    picture: {
      scene: 'ilivfit', live: 'tour',
      alt: "The iLivFit Hub on a computer and a phone: a search for gyms, trainers and events over a Find Your Fit banner, and a trainer couple's featured story.",
    },
  },
};

export const MORE_WORK = [
  {
    name: 'Inbox Triage', kind: 'AI tool', builtWith: 'TypeScript, Vue 3, Ollama',
    label: 'App', href: 'https://benringia.github.io/inbox-triage/', hue: 'automation',
    picture: { src: 'img/scenes/inbox-triage-desk.webp', width: 800, height: 505, small: 'img/scenes/inbox-triage-desk-400.webp', smallWidth: 400 },
  },
  {
    name: 'Filigrane', kind: 'KYC demo', builtWith: 'React, TypeScript',
    label: 'App', href: 'https://benringia.github.io/kyc-onboarding-demo/', hue: 'ai',
    picture: { src: 'img/scenes/kyc-desk.webp', width: 800, height: 505, small: 'img/scenes/kyc-desk-400.webp', smallWidth: 400 },
  },
  {
    name: 'One More Pack landing page', kind: 'Motion page', builtWith: 'GSAP, ScrollTrigger, Flip',
    label: 'Site', href: 'https://benringia.github.io/one-more-pack-landing/', hue: 'motion',
    picture: { src: 'img/scenes/landing-desk.webp', width: 800, height: 505, small: 'img/scenes/landing-desk-400.webp', smallWidth: 400 },
  },
  {
    name: 'One More Pack', kind: 'Roblox game', builtWith: 'Luau, Rojo, Claude Code, Blender',
    label: 'Play', href: 'https://www.roblox.com/games/75599593337434', hue: 'ai',
    picture: { src: 'img/one-more-pack.webp', width: 1000, height: 562, small: 'img/one-more-pack-s.webp', smallWidth: 640 },
  },
  {
    name: 'Kiln & Tide email', kind: 'HTML email', builtWith: 'Klaviyo, VML, dark mode',
    label: 'Email', href: 'https://benringia.github.io/kiln-and-tide-email/', hue: 'email',
    picture: { src: 'img/scenes/kiln-and-tide-desk.webp', width: 800, height: 505, small: 'img/scenes/kiln-and-tide-desk-400.webp', smallWidth: 400 },
  },
  {
    name: 'One More Pack email', kind: 'HTML email', builtWith: 'Mailchimp, inline CSS',
    label: 'Email', href: 'https://benringia.github.io/one-more-pack-email/', hue: 'email',
    picture: { src: 'img/scenes/one-more-pack-email-desk.webp', width: 800, height: 505, small: 'img/scenes/one-more-pack-email-desk-400.webp', smallWidth: 400 },
  },
  {
    name: 'iLivFit Hub', kind: 'Client platform', builtWith: 'GoHighLevel, JavaScript, Claude Code',
    label: 'Site', href: 'https://ilivfit.com/ilf-platform-hub', hue: 'ai',
    picture: { src: 'img/scenes/ilivfit-desk.webp', width: 800, height: 505, small: 'img/scenes/ilivfit-desk-400.webp', smallWidth: 400 },
  },
  {
    name: 'Fish', kind: 'AI tool', builtWith: 'Node.js, Express, Railway',
    label: 'App', href: 'https://workflow-automation-bot.vercel.app/', hue: 'ai',
    picture: { src: 'img/scenes/fish-desk.webp', width: 800, height: 505, small: 'img/scenes/fish-desk-400.webp', smallWidth: 400 },
  },
  {
    name: 'Petfit', kind: 'Web app', builtWith: 'Vue 3, Supabase, Tailwind',
    label: 'App', href: 'https://virtual-pet-fitness.vercel.app/', hue: 'ai',
    picture: { src: 'img/more/petfit.webp', width: 800, height: 500, small: 'img/more/petfit-400.webp', smallWidth: 400 },
  },
  {
    name: 'Foofash', kind: 'Shopify theme', builtWith: 'Liquid, Tailwind, Vite',
    label: 'Store', href: 'https://foofash-wtvxabrx.myshopify.com/', hue: 'shopify',
    picture: { src: 'img/scenes/foofash-desk.webp', width: 800, height: 505, small: 'img/scenes/foofash-desk-400.webp', smallWidth: 400 },
  },
  {
    name: 'Ben Dev Store', kind: 'Shopify theme', builtWith: 'Liquid, Tailwind, Alpine',
    label: 'Code', href: 'https://github.com/benringia/ben-store-shopify-v2', hue: 'shopify',
    picture: { src: 'img/ben-dev-store.webp', width: 1200, height: 622, small: 'img/ben-dev-store-s.webp', smallWidth: 640 },
  },
  {
    name: 'Testemp', kind: 'Client store', builtWith: 'Siteglide, Liquid, Tailwind',
    label: 'Site', href: 'https://www.testemp.co.uk/', hue: 'shopify',
    picture: { src: 'img/scenes/testemp-desk.webp', width: 800, height: 505, small: 'img/scenes/testemp-desk-400.webp', smallWidth: 400 },
  },
  {
    name: 'Barlow Blinds', kind: 'Client site, quote engine', builtWith: 'Siteglide, Liquid, Tailwind',
    label: 'Site', href: 'https://www.barlowblinds.com/', hue: 'client',
    picture: { src: 'img/more/barlow-blinds.webp', width: 800, height: 500, small: 'img/more/barlow-blinds-400.webp', smallWidth: 400 },
  },
  {
    name: 'Byrom Audiology', kind: 'Client site, shop', builtWith: 'Siteglide, Liquid, Tailwind',
    label: 'Site', href: 'https://byrom-new-site.uk-siteglide.com/', hue: 'client',
    picture: { src: 'img/more/byrom-audiology.webp', width: 800, height: 500, small: 'img/more/byrom-audiology-400.webp', smallWidth: 400 },
  },
  {
    name: 'LDP Transport', kind: 'Client site', builtWith: 'Siteglide, Liquid, Tailwind',
    label: 'Site', href: 'https://www.transportldp.co.uk/', hue: 'client',
    picture: { src: 'img/more/ldp-transport.webp', width: 800, height: 500, small: 'img/more/ldp-transport-400.webp', smallWidth: 400 },
  },
  {
    name: 'Hortons Steam Fair', kind: 'Client site', builtWith: 'Siteglide, Liquid, Tailwind',
    label: 'Site', href: 'https://www.hortonssteamfair.co.uk/', hue: 'client',
    picture: { src: 'img/more/hortons-steam-fair.webp', width: 800, height: 500, small: 'img/more/hortons-steam-fair-400.webp', smallWidth: 400 },
  },
  {
    name: 'Bezza Wear', kind: 'Store', builtWith: 'Wix',
    label: 'Site', href: 'https://bezzawear.com/', hue: 'client',
    picture: { src: 'img/more/bezza-wear.webp', width: 800, height: 500, small: 'img/more/bezza-wear-400.webp', smallWidth: 400 },
  },
  {
    name: 'Flappy Plane', kind: 'Browser game', builtWith: 'Godot, GDScript, no AI',
    label: 'Play', href: 'https://benringia.github.io/FlappyPlane/', hue: 'ai',
    picture: { src: 'img/more/flappy-plane.webp', width: 800, height: 500, small: 'img/more/flappy-plane-400.webp', smallWidth: 400 },
  },
];

export const EXPERIENCE = [
  { when: '2026', role: 'AI designer and developer, Holistic SEO Digital', text: 'Landing pages designed in Figma and built with Claude Code for client sites.' },
  { when: '2026', role: 'Claude Code and GoHighLevel developer, iLivFit', text: 'The iLivFit platform hub: listings, search, maps and events.' },
  { when: '2023 to 2025', role: 'Web developer, Website Success', text: 'Siteglide client sites and web apps with logins, quote engines and stores, plus email templates.' },
  { when: '2022', role: 'Frontend engineer, AlphaFour', text: 'Vue.js and Tailwind interfaces from Figma.' },
  { when: '2021', role: 'Software engineer, Accenture', text: 'React and C# features in an Agile team.' },
  { when: '2016 to 2021', role: 'Web developer', text: 'WordPress themes and company websites for three employers.' },
];

export const FACTS = [
  ['Looking for', 'A full-time remote role'],
  ['Can start', 'Right away'],
  ['Based in', 'Iligan City, Philippines'],
  ['Time zone', 'UTC+8'],
  ['Hours', 'Overlap with US, UK and Australian teams'],
  ['Replies', 'Usually within a day'],
];

export const HERO_FACTS = [
  ['Full-time remote', 'Can start right away'],
  ['UTC+8', 'Overlaps US, UK and Australian teams'],
  ['Replies within a day', 'Send me the job post'],
  ['Claude Code daily', 'Tests first, every change read'],
];

export const LEDE = "I'm Ben, a frontend developer with nine years of HTML, CSS and JavaScript.";

export const HOW = {
  steps: [
    { id: 'design', title: 'Design', text: 'I start from the design in Figma, build mobile first and check each page at phone, tablet and desktop widths.' },
    { id: 'build', title: 'Build', text: 'I build with Claude Code every day: I write the tests first, a second AI reviews each branch, and I read every change.' },
    { id: 'measure', title: 'Measure', text: 'I write down what I measure: load times, layout shifts and email sizes. The landing page has its own speed report.' },
  ],
  // The Foofash store's top at the three widths the design step checks, smallest first.
  widths: [
    { w: 'phone', label: '390 px phone', src: 'img/scenes/foofash-phone.webp', width: 300, height: 649 },
    { w: 'tablet', label: '900 px tablet', src: 'img/how/foofash-tablet.webp', width: 540, height: 420 },
    { w: 'desk', label: '1440 px desktop', src: 'img/scenes/foofash-desk.webp', width: 800, height: 505 },
  ],
  terminal: ['$ node --test', `running ${TEST_COUNT} tests`, `pass ${TEST_COUNT}   fail 0`],
  review: {
    title: 'Second review of my landing page',
    found: 'The contrast check skipped the worst 1% of pixels: 3.14:1.',
    fixed: 'Fixed: every pixel checked, 4.64:1 at worst.',
  },
  measures: [
    { value: 150, digits: 0, unit: ' KB', label: 'the most any page of this site loads before you scroll' },
    { value: 4.64, digits: 2, unit: ':1', label: 'the worst text contrast on my landing page, every pixel checked' },
    { value: TEST_COUNT, digits: 0, unit: '', label: 'tests on this site, run before every change ships' },
  ],
  caught: 'On my landing page, the AI review found my contrast check skipped the worst 1% of pixels behind the text, where it fell to 3.14:1. The check now tests every pixel, and I fixed the pictures instead of dimming the page: 4.64:1 at worst.',
};
