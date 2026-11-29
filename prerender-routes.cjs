#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const Beasties = require('beasties');
const { SITE_URL } = require('./src/config/site.cjs');
const gitoryxGuide = require('./src/lib/gitoryxGuide.json');

const DIST_DIR = path.join(__dirname, 'dist');
const INDEX_FILE = path.join(DIST_DIR, 'index.html');

// Maps each prerendered route to its lazy page source so we can resolve, from
// the Vite manifest, the exact JS chunks needed to render it and preload them.
const ROUTE_SOURCE = {
  home: 'src/pages/Landing.tsx',
  playground: 'src/pages/Index.tsx',
  gdb: 'src/pages/GdbLearning.tsx',
  valgrind: 'src/pages/ValgrindLearning.tsx',
  gitoryx: 'src/pages/GitoryxLearning.tsx',
  gitPracticeGame: 'src/pages/GitPracticeGame.tsx',
  gitBranchPractice: 'src/pages/GitBranchPractice.tsx',
  gitMergeConflicts: 'src/pages/GitMergeConflicts.tsx',
  gitRemoteWorkflow: 'src/pages/GitRemoteWorkflow.tsx',
  gitResetGuide: 'src/pages/GitResetGuide.tsx',
  valgrindMemoryLeaks: 'src/pages/ValgrindMemoryLeaks.tsx',
};

const readManifest = () => {
  for (const p of [
    path.join(DIST_DIR, '.vite', 'manifest.json'),
    path.join(DIST_DIR, 'manifest.json'),
  ]) {
    if (fs.existsSync(p)) {
      try {
        return JSON.parse(fs.readFileSync(p, 'utf8'));
      } catch {
        return null;
      }
    }
  }
  return null;
};

const MANIFEST = readManifest();

/** Walk the static-import graph of a route's page chunk → list of /assets/*.js to modulepreload. */
const getRouteChunkPreloads = (routeKey) => {
  const source = ROUTE_SOURCE[routeKey];
  if (!MANIFEST || !source || !MANIFEST[source]) return [];
  const files = new Set();
  const visit = (key) => {
    const entry = MANIFEST[key];
    if (!entry || !entry.file || files.has(entry.file)) return;
    files.add(entry.file);
    // Only follow static imports (synchronously needed); skip dynamicImports (lazy widgets).
    (entry.imports || []).forEach(visit);
  };
  visit(source);
  return [...files].map((file) => `/${file}`.replace(/^\/+/, '/'));
};
const LOCALES = ['en', 'es', 'ca', 'fr'];
const DEFAULT_LOCALE = 'en';
const OG_LOCALE_MAP = {
  en: 'en_US',
  es: 'es_ES',
  ca: 'ca_ES',
  fr: 'fr_FR',
};

const ROUTES = [
  { key: 'home', path: '/' },
  { key: 'playground', path: '/playground' },
  { key: 'gdb', path: '/gdb' },
  { key: 'valgrind', path: '/valgrind' },
  { key: 'gitoryx', path: '/gitoryx' },
  { key: 'gitPracticeGame', path: '/git-practice-game' },
  { key: 'gitBranchPractice', path: '/git-branch-practice' },
  { key: 'gitMergeConflicts', path: '/git-merge-conflicts' },
  { key: 'gitRemoteWorkflow', path: '/git-remote-workflow' },
  { key: 'gitResetGuide', path: '/git-reset-guide' },
  { key: 'valgrindMemoryLeaks', path: '/valgrind-memory-leaks' },
];

/** WebP optimizado; debe coincidir con `heroWebpSrc(HERO_IMAGES[…])` en `SeoLandingPage.tsx`. */
const LANDING_HERO_IMAGES = {
  gitPracticeGame: '/hero-git-practice-game.webp',
  gitBranchPractice: '/hero-git-branch-practice.webp',
  gitMergeConflicts: '/hero-git-merge-conflicts.webp',
  valgrindMemoryLeaks: '/hero-valgrind-memory-leaks.webp',
  gitRemoteWorkflow: '/hero-git-practice-game.webp',
  gitResetGuide: '/hero-git-branch-practice.webp',
};

const LANDING_HERO_MOBILE_IMAGES = {
  gitPracticeGame: '/hero-git-practice-game-sm.webp',
  gitBranchPractice: '/hero-git-branch-practice-sm.webp',
  gitMergeConflicts: '/hero-git-merge-conflicts-sm.webp',
  valgrindMemoryLeaks: '/hero-valgrind-memory-leaks-sm.webp',
  gitRemoteWorkflow: '/hero-git-practice-game-sm.webp',
  gitResetGuide: '/hero-git-branch-practice-sm.webp',
};

const LANDING_HERO_PNG = {
  gitPracticeGame: '/hero-git-practice-game.png',
  gitBranchPractice: '/hero-git-branch-practice.png',
  gitMergeConflicts: '/hero-git-merge-conflicts.png',
  valgrindMemoryLeaks: '/hero-valgrind-memory-leaks.png',
  gitRemoteWorkflow: '/hero-git-practice-game.png',
  gitResetGuide: '/hero-git-branch-practice.png',
};

const LANDING_ROUTE_CONFIG = {
  gitPracticeGame: {
    primaryHref: (locale) => `${getLocalizedPath('/playground', locale)}?exercise=feature-branch`,
    secondaryPath: '/',
    related: ['gitBranchPractice', 'gitMergeConflicts', 'gdb'],
  },
  gitBranchPractice: {
    primaryHref: (locale) => `${getLocalizedPath('/playground', locale)}?exercise=feature-branch`,
    secondaryPath: '/',
    related: ['gitPracticeGame', 'gitMergeConflicts', 'gdb'],
  },
  gitMergeConflicts: {
    primaryHref: (locale) => `${getLocalizedPath('/playground', locale)}?exercise=merge-conflicts`,
    secondaryPath: '/',
    related: ['gitBranchPractice', 'gitPracticeGame', 'gdb'],
  },
  valgrindMemoryLeaks: {
    primaryHref: (locale) => getLocalizedPath('/valgrind', locale),
    secondaryPath: '/',
    related: ['valgrind', 'gdb', 'gitPracticeGame'],
  },
  gitRemoteWorkflow: {
    primaryHref: (locale) => `${getLocalizedPath('/playground', locale)}?exercise=remote-workflow`,
    secondaryPath: '/playground',
    related: ['gitPracticeGame', 'gitResetGuide', 'gitMergeConflicts', 'gdb'],
  },
  gitResetGuide: {
    primaryHref: (locale) => `${getLocalizedPath('/playground', locale)}?exercise=undo-changes`,
    secondaryPath: '/playground',
    related: ['gitRemoteWorkflow', 'gitBranchPractice', 'gitMergeConflicts', 'gdb'],
  },
};

const translations = Object.fromEntries(
  LOCALES.map((locale) => {
    const file = path.join(__dirname, 'src', 'i18n', 'locales', `${locale}.json`);
    return [locale, JSON.parse(fs.readFileSync(file, 'utf8'))];
  })
);

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const normalizePath = (pathname) => {
  if (!pathname || pathname === '/') {
    return '/';
  }

  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
};

const ensureTrailingSlash = (pathname) => {
  if (!pathname || pathname === '/') {
    return '/';
  }

  return pathname.endsWith('/') ? pathname : `${pathname}/`;
};

function getLocalizedPath(pathname, locale) {
  const normalized = normalizePath(pathname);
  const localized =
    locale === DEFAULT_LOCALE
      ? normalized
      : normalized === '/'
        ? `/${locale}`
        : `/${locale}${normalized}`;

  return ensureTrailingSlash(localized);
}

const getLocalizedUrl = (pathname, locale) => `${SITE_URL}${getLocalizedPath(pathname, locale)}`;

const t = (locale, key, fallback = '') => {
  const value = key.split('.').reduce((acc, segment) => acc && acc[segment], translations[locale]);
  return value ?? fallback;
};

const isLandingRoute = (routeKey) => Object.prototype.hasOwnProperty.call(LANDING_ROUTE_CONFIG, routeKey);

const buildHeroPictureMarkup = (routeKey, locale) => {
  const webp = LANDING_HERO_IMAGES[routeKey];
  const mobileWebp = LANDING_HERO_MOBILE_IMAGES[routeKey];
  const png = LANDING_HERO_PNG[routeKey];
  if (!webp || !png) {
    return '';
  }

  const alt = escapeHtml(t(locale, `landingPages.${routeKey}.heroTitle`));
  const webpSrcSet = mobileWebp ? `${mobileWebp} 960w, ${webp} 1200w` : `${webp} 1200w`;

  return `
                <div class="relative aspect-[1200/670] overflow-hidden rounded-b-2xl bg-gradient-to-br from-muted/40 via-background to-muted/20">
                  <picture>
                    <source type="image/webp" srcset="${webpSrcSet}" sizes="(min-width: 1024px) min(42vw, 720px), 100vw" />
                    <img src="${png}" alt="${alt}" width="1200" height="670" sizes="(min-width: 1024px) min(42vw, 720px), 100vw" fetchpriority="high" loading="eager" decoding="async" class="h-full w-full object-cover object-top" />
                  </picture>
                </div>`;
};

const buildAlternateLinks = (routePath) => {
  const defaultUrl = getLocalizedUrl(routePath, DEFAULT_LOCALE);

  return [
    { hreflang: 'x-default', href: defaultUrl },
    ...LOCALES.map((locale) => ({
      hreflang: locale,
      href: getLocalizedUrl(routePath, locale),
    })),
  ];
};

const getRouteTitle = (locale, routeKey) => {
  switch (routeKey) {
    case 'gdb':
      return t(locale, 'gdb.pageTitle');
    case 'valgrind':
      return t(locale, 'valgrind.pageTitle');
    case 'gitoryx':
      return t(locale, 'gitoryx.pageTitle');
    case 'home':
      return t(locale, 'general.title');
    case 'playground':
      return t(locale, 'seo.playground.title');
    default:
      return t(locale, `landingPages.${routeKey}.heroTitle`);
  }
};

const getRouteDescription = (locale, routeKey) => {
  switch (routeKey) {
    case 'gdb':
      return t(locale, 'gdb.subtitle');
    case 'valgrind':
      return t(locale, 'valgrind.intro.subtitle');
    case 'gitoryx':
      return t(locale, 'gitoryx.start.summary');
    case 'home':
      return t(locale, 'home.seoIntroShort');
    case 'playground':
      return t(locale, 'seo.playground.description');
    default:
      return t(locale, `landingPages.${routeKey}.heroDescription`);
  }
};

const getOgImageForRoute = (routeKey) => {
  const hero = LANDING_HERO_PNG[routeKey];
  return hero ? `${SITE_URL}${hero}` : `${SITE_URL}/og-image.png`;
};

const buildBreadcrumbSchema = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
});

const buildSeoBlock = (route, locale) => {
  const title = t(locale, `seo.${route.key}.title`);
  const description = t(locale, `seo.${route.key}.description`);
  const canonicalUrl = getLocalizedUrl(route.path, locale);
  const ogImage = getOgImageForRoute(route.key);
  const alternateLinks = buildAlternateLinks(route.path)
    .map(
      (alternate) =>
        `    <link data-rh="true" rel="alternate" hreflang="${alternate.hreflang}" href="${escapeHtml(alternate.href)}" />`
    )
    .join('\n');

  return [
    `    <title data-rh="true">${escapeHtml(title)}</title>`,
    `    <meta data-rh="true" name="description" content="${escapeHtml(description)}" />`,
    `    <meta data-rh="true" name="robots" content="index, follow" />`,
    `    <meta data-rh="true" name="content-language" content="${locale}" />`,
    `    <link data-rh="true" rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    alternateLinks,
    `    <meta data-rh="true" property="og:title" content="${escapeHtml(title)}" />`,
    `    <meta data-rh="true" property="og:description" content="${escapeHtml(description)}" />`,
    `    <meta data-rh="true" property="og:type" content="website" />`,
    `    <meta data-rh="true" property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `    <meta data-rh="true" property="og:image" content="${ogImage}" />`,
    `    <meta data-rh="true" property="og:site_name" content="Game4Git" />`,
    `    <meta data-rh="true" property="og:locale" content="${OG_LOCALE_MAP[locale]}" />`,
    `    <meta data-rh="true" name="twitter:card" content="summary_large_image" />`,
    `    <meta data-rh="true" name="twitter:title" content="${escapeHtml(title)}" />`,
    `    <meta data-rh="true" name="twitter:description" content="${escapeHtml(description)}" />`,
    `    <meta data-rh="true" name="twitter:image" content="${ogImage}" />`,
    `    <meta data-rh="true" name="twitter:site" content="@gitgame" />`,
  ].join('\n');
};

const buildFaqSchemaBlock = (entries) => {
  if (!Array.isArray(entries) || entries.length === 0) {
    return null;
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: entries.map((entry) => ({
      '@type': 'Question',
      name: entry.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: entry.a,
      },
    })),
  };
};

const buildStructuredData = (route, locale) => {
  const title = t(locale, `seo.${route.key}.title`);
  const description = t(locale, `seo.${route.key}.description`);
  const url = getLocalizedUrl(route.path, locale);

  if (route.key === 'home') {
    const appSchema = {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Game4Git',
      url,
      description,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Any',
      inLanguage: locale,
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      publisher: {
        '@type': 'Organization',
        name: 'Game4Git',
        url: SITE_URL,
      },
    };

    const faqSchema = buildFaqSchemaBlock(
      [1, 2, 3, 4].map((index) => ({
        q: t(locale, `home.faq.q${index}`),
        a: t(locale, `home.faq.a${index}`),
      }))
    );

    return [
      '    <script data-rh="true" type="application/ld+json">',
      `      ${JSON.stringify(appSchema)}`,
      '    </script>',
      '    <script data-rh="true" type="application/ld+json">',
      `      ${JSON.stringify(faqSchema)}`,
      '    </script>',
    ].join('\n');
  }

  const pageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    url,
    description,
    inLanguage: locale,
    isPartOf: {
      '@type': 'WebSite',
      name: 'Game4Git',
      url: SITE_URL,
    },
  };

  const faqEntries = isLandingRoute(route.key)
    ? t(locale, `landingPages.${route.key}.faq`, [])
    : route.key === 'gdb' || route.key === 'valgrind' || route.key === 'gitoryx'
      ? [1, 2, 3, 4]
          .map((index) => ({
            q: t(locale, `${route.key}.faq.q${index}`),
            a: t(locale, `${route.key}.faq.a${index}`),
          }))
          .filter((entry) => entry.q && entry.a)
      : [];
  const faqSchema = buildFaqSchemaBlock(faqEntries);
  const schemaBlocks = [
    '    <script data-rh="true" type="application/ld+json">',
    `      ${JSON.stringify(pageSchema)}`,
    '    </script>',
  ];

  if (faqSchema) {
    schemaBlocks.push(
      '    <script data-rh="true" type="application/ld+json">',
      `      ${JSON.stringify(faqSchema)}`,
      '    </script>'
    );
  }

  const guidePageTitleKey =
    route.key === 'gdb'
      ? 'gdb.pageTitle'
      : route.key === 'valgrind'
        ? 'valgrind.pageTitle'
        : route.key === 'gitoryx'
          ? 'gitoryx.pageTitle'
          : null;

  const breadcrumbItems = guidePageTitleKey
      ? [
          { name: t(locale, 'general.title'), url: getLocalizedUrl('/', locale) },
          {
            name: t(locale, guidePageTitleKey),
            url,
          },
        ]
      : isLandingRoute(route.key)
        ? [
            { name: t(locale, 'general.title'), url: getLocalizedUrl('/', locale) },
            { name: t(locale, `landingPages.${route.key}.heroTitle`), url },
          ]
        : null;

  if (breadcrumbItems) {
    schemaBlocks.push(
      '    <script data-rh="true" type="application/ld+json">',
      `      ${JSON.stringify(buildBreadcrumbSchema(breadcrumbItems))}`,
      '    </script>'
    );
  }

  return schemaBlocks.join('\n');
};

const buildHomeMarkup = (locale) => {
  const gdbPath = getLocalizedPath('/gdb', locale);
  const valgrindPath = getLocalizedPath('/valgrind', locale);
  const gitoryxPath = getLocalizedPath('/gitoryx', locale);
  const guideRoutes = [
    { key: 'gitoryx', path: '/gitoryx' },
    { key: 'gitPracticeGame', path: '/git-practice-game' },
    { key: 'gitBranchPractice', path: '/git-branch-practice' },
    { key: 'gitMergeConflicts', path: '/git-merge-conflicts' },
    { key: 'valgrindMemoryLeaks', path: '/valgrind-memory-leaks' },
  ];

  // The hero mirrors the one in src/pages/Landing.tsx, same classes and text. Its
  // paragraph is the LCP element: if React's version is larger than the prerendered
  // one, LCP is only reached after all the JavaScript has run. The <!-- --> marks
  // split text nodes where React does: shaping differs by a fraction of a pixel
  // otherwise, which is enough to count as a larger element. See also inlineHeroFont.
  const text = (key) => escapeHtml(t(locale, key));
  const link = (pathname, label) =>
    `<a href="${escapeHtml(getLocalizedPath(pathname, locale))}" class="underline hover:text-primary">${label}</a>`;
  const practice = link('/git-practice-game', text('home.guides.gitPractice.title'));
  const gitoryx = link('/gitoryx', escapeHtml(t(locale, 'home.seoIntroGitoryx', 'Gitoryx')));
  const branches = link('/git-branch-practice', text('landingPages.gitBranchPractice.eyebrow'));
  const conflicts = link('/git-merge-conflicts', text('landingPages.gitMergeConflicts.eyebrow'));
  const leaks = link('/valgrind-memory-leaks', text('landingPages.valgrindMemoryLeaks.eyebrow'));
  const and = text('home.seoIntroAnd');
  const split = '<!-- -->';

  return `
      <main>
        <section class="bg-surface-warm dark:bg-muted/20 border-b border-border/60">
          <div class="container max-w-full px-4 sm:px-6 lg:px-8 py-12 md:py-20">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center max-w-6xl mx-auto">
              <div>
                <div class="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-orange-brand-accessible mb-4" aria-hidden="true">
                  <span class="w-1.5 h-1.5 rounded-full bg-orange-brand"></span>${text('home.eyebrow')}
                </div>
                <h1 class="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight mb-4">${text('general.title')}</h1>
                <section class="max-w-lg mb-6">
                  <p class="text-sm text-muted-foreground leading-relaxed sm:hidden">${text('home.seoIntroMobile')}${split} ${link('/playground', text('nav.playground'))} · ${practice} · ${gitoryx} · ${branches} · ${conflicts}.</p>
                  <p class="hidden sm:block text-sm text-muted-foreground leading-relaxed">${text('home.seoIntroShort')}${split} ${practice} ${split}${and}${split} ${branches}, ${conflicts}, ${gitoryx}, ${leaks}.${split} ${link('/gdb', 'GDB')} ${split}${and}${split} ${link('/valgrind', 'Valgrind')} ${split}${text('home.seoIntroTailShort')}</p>
                </section>
                <div class="flex flex-wrap items-center gap-2">
                  <a class="inline-flex min-h-11 items-center rounded-lg border border-orange-brand bg-background px-4 text-sm font-semibold text-orange-brand-accessible dark:border-orange-400 dark:text-orange-300" href="${escapeHtml(gitoryxPath)}">${text('home.gitoryxCta')}</a>
                </div>
              </div>
            </div>
          </div>
        </section>
        <div class="container px-4 sm:px-6 lg:px-8 py-8">
        <section class="mx-auto max-w-3xl mt-8 rounded-xl border bg-card p-6">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'welcome.title'))}</h2>
          <p class="mt-2 text-sm text-muted-foreground">${escapeHtml(t(locale, 'welcome.introShortImproved'))}</p>
          <div class="mt-4 flex flex-wrap gap-3">
            <a class="underline" href="${escapeHtml(gdbPath)}">GDB</a>
            <a class="underline" href="${escapeHtml(valgrindPath)}">Valgrind</a>
          </div>
        </section>
        <section class="mx-auto max-w-6xl mt-8">
          <h2 class="text-xl font-semibold text-center">${escapeHtml(t(locale, 'home.guidesTitle'))}</h2>
          <p class="mt-2 text-sm text-muted-foreground text-center max-w-3xl mx-auto">${escapeHtml(t(locale, 'home.guidesDescription'))}</p>
          <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            ${guideRoutes
              .map(
                (route) => `
            <article class="rounded-xl border bg-card p-4">
              <h3 class="font-medium">${escapeHtml(getRouteTitle(locale, route.key))}</h3>
              <p class="mt-2 text-sm text-muted-foreground">${escapeHtml(getRouteDescription(locale, route.key))}</p>
              <a class="mt-4 inline-flex text-sm underline" href="${escapeHtml(getLocalizedPath(route.path, locale))}">${escapeHtml(t(locale, 'home.guidesPrimaryCta'))}</a>
            </article>`
              )
              .join('')}
          </div>
        </section>
        <section class="mx-auto max-w-3xl mt-8">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'home.faqTitle'))}</h2>
          <dl class="mt-4 space-y-4">
            ${[1, 2, 3, 4]
              .map(
                (index) => `
            <div class="rounded-lg border bg-card p-4">
              <dt class="font-medium">${escapeHtml(t(locale, `home.faq.q${index}`))}</dt>
              <dd class="mt-2 text-sm text-muted-foreground">${escapeHtml(t(locale, `home.faq.a${index}`))}</dd>
            </div>`
              )
              .join('')}
          </dl>
        </section>
        </div>
      </main>`;
};

const buildGdbMarkup = (locale) => {
  const homePath = getLocalizedPath('/', locale);
  const useCaseKeys = ['useCase1', 'useCase2', 'useCase3', 'useCase4'];
  const cheatsheetItems = ['run', 'break', 'breakLine', 'next', 'step', 'continue', 'print', 'backtrace', 'quit'];
  const useCasesHtml = useCaseKeys
    .map(
      (key) =>
        `<li><strong>${escapeHtml(t(locale, `gdb.commonUseCases.${key}.title`))}:</strong> ${escapeHtml(t(locale, `gdb.commonUseCases.${key}.description`))}</li>`
    )
    .join('\n            ');
  const cheatsheetHtml = cheatsheetItems
    .map((key) => {
      const label = key === 'breakLine' ? 'break file:line' : key;
      const desc = t(locale, `gdb.cheatsheet.items.${key}`);
      return desc ? `<li><code>${escapeHtml(label)}</code> — ${escapeHtml(desc)}</li>` : '';
    })
    .filter(Boolean)
    .join('\n            ');

  return `
      <main class="container min-h-screen px-4 sm:px-6 lg:px-8 py-8">
        <header class="mx-auto max-w-3xl text-center">
          <a class="underline text-sm" href="${escapeHtml(homePath)}">${escapeHtml(t(locale, 'common.backToHome', 'Back to Home'))}</a>
          <h1 class="mt-3 text-3xl sm:text-4xl font-bold tracking-tight">${escapeHtml(t(locale, 'gdb.pageTitle'))}</h1>
          <p class="mt-3 text-sm sm:text-base text-muted-foreground">${escapeHtml(t(locale, 'gdb.subtitle'))}</p>
        </header>
        <section class="mx-auto max-w-3xl mt-8 rounded-xl border bg-card p-6">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'gdb.concepts.title'))}</h2>
          <ul class="mt-4 space-y-3 text-sm text-muted-foreground">
            <li><strong>${escapeHtml(t(locale, 'gdb.concepts.breakpoints.title'))}:</strong> ${escapeHtml(t(locale, 'gdb.concepts.breakpoints.desc'))}</li>
            <li><strong>${escapeHtml(t(locale, 'gdb.concepts.watchpoints.title'))}:</strong> ${escapeHtml(t(locale, 'gdb.concepts.watchpoints.desc'))}</li>
            <li><strong>${escapeHtml(t(locale, 'gdb.concepts.stack.title'))}:</strong> ${escapeHtml(t(locale, 'gdb.concepts.stack.desc'))}</li>
            <li><strong>${escapeHtml(t(locale, 'gdb.concepts.memory.title'))}:</strong> ${escapeHtml(t(locale, 'gdb.concepts.memory.desc'))}</li>
          </ul>
        </section>
        <section class="mx-auto max-w-3xl mt-8 rounded-xl border bg-card p-6">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'gdb.commonUseCases.title'))}</h2>
          <ul class="mt-4 space-y-3 text-sm text-muted-foreground">
            ${useCasesHtml}
          </ul>
        </section>
        <section class="mx-auto max-w-3xl mt-8 rounded-xl border bg-card p-6">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'gdb.cheatsheet.title'))}</h2>
          <p class="mt-2 text-sm text-muted-foreground">${escapeHtml(t(locale, 'gdb.cheatsheet.description'))}</p>
          <ul class="mt-4 space-y-2 text-sm text-muted-foreground">
            ${cheatsheetHtml}
          </ul>
        </section>
      </main>`;
};

const buildValgrindMarkup = (locale) => {
  const homePath = getLocalizedPath('/', locale);
  const errorTypeKeys = ['memoryLeaks', 'invalidAccess', 'uninitializedValue', 'doubleFree', 'mismatchedFree', 'overlappingMemory'];
  const errorTypesHtml = errorTypeKeys
    .map(
      (key) =>
        `<li><strong>${escapeHtml(t(locale, `valgrind.errorTypes.${key}.title`))}:</strong> ${escapeHtml(t(locale, `valgrind.errorTypes.${key}.description`))}</li>`
    )
    .filter((html) => html && !html.includes('undefined'))
    .join('\n            ');
  const commandsHtml = [
    { key: 'basic', titleKey: 'valgrind.commands.basic.title', descKey: 'valgrind.commands.basic.description' },
    { key: 'leak', titleKey: 'valgrind.commands.leak.title', descKey: 'valgrind.commands.leak.description' },
    { key: 'perf', titleKey: 'valgrind.commands.perf.title', descKey: 'valgrind.commands.perf.description' },
  ]
    .map(
      (c) =>
        `<li><strong>${escapeHtml(t(locale, c.titleKey))}:</strong> ${escapeHtml(t(locale, c.descKey))}</li>`
    )
    .join('\n            ');

  return `
      <main class="container min-h-screen px-4 sm:px-6 lg:px-8 py-8">
        <header class="mx-auto max-w-3xl text-center">
          <a class="underline text-sm" href="${escapeHtml(homePath)}">${escapeHtml(t(locale, 'common.backToHome', 'Back to Home'))}</a>
          <h1 class="mt-3 text-3xl sm:text-4xl font-bold tracking-tight">${escapeHtml(t(locale, 'valgrind.pageTitle'))}</h1>
          <p class="mt-3 text-sm sm:text-base text-muted-foreground">${escapeHtml(t(locale, 'valgrind.intro.subtitle'))}</p>
        </header>
        <section class="mx-auto max-w-3xl mt-8 rounded-xl border bg-card p-6">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'valgrind.tools.title'))}</h2>
          <ul class="mt-4 space-y-3 text-sm text-muted-foreground">
            <li><strong>${escapeHtml(t(locale, 'valgrind.tools.tool1.title'))}:</strong> ${escapeHtml(t(locale, 'valgrind.tools.tool1.description'))}</li>
            <li><strong>${escapeHtml(t(locale, 'valgrind.tools.tool2.title'))}:</strong> ${escapeHtml(t(locale, 'valgrind.tools.tool2.description'))}</li>
            <li><strong>${escapeHtml(t(locale, 'valgrind.tools.tool3.title'))}:</strong> ${escapeHtml(t(locale, 'valgrind.tools.tool3.description'))}</li>
            <li><strong>${escapeHtml(t(locale, 'valgrind.tools.tool4.title'))}:</strong> ${escapeHtml(t(locale, 'valgrind.tools.tool4.description'))}</li>
          </ul>
        </section>
        <section class="mx-auto max-w-3xl mt-8 rounded-xl border bg-card p-6">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'valgrind.errorTypes.title'))}</h2>
          <p class="mt-2 text-sm text-muted-foreground">${escapeHtml(t(locale, 'valgrind.errorTypes.description'))}</p>
          <ul class="mt-4 space-y-3 text-sm text-muted-foreground">
            ${errorTypesHtml}
          </ul>
        </section>
        <section class="mx-auto max-w-3xl mt-8 rounded-xl border bg-card p-6">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'valgrind.commands.header.title'))}</h2>
          <p class="mt-2 text-sm text-muted-foreground">${escapeHtml(t(locale, 'valgrind.commands.header.description'))}</p>
          <ul class="mt-4 space-y-3 text-sm text-muted-foreground">
            ${commandsHtml}
          </ul>
        </section>
      </main>`;
};

const buildPlaygroundMarkup = (locale) => {
  const homePath = getLocalizedPath('/', locale);
  const gdbPath = getLocalizedPath('/gdb', locale);
  const valgrindPath = getLocalizedPath('/valgrind', locale);
  const gitoryxPath = getLocalizedPath('/gitoryx', locale);
  const guideRoutes = [
    { key: 'gitPracticeGame', path: '/git-practice-game' },
    { key: 'gitBranchPractice', path: '/git-branch-practice' },
    { key: 'gitMergeConflicts', path: '/git-merge-conflicts' },
    { key: 'valgrindMemoryLeaks', path: '/valgrind-memory-leaks' },
  ];

  const guideListHtml = guideRoutes
    .map(
      (r) =>
        `<li><a class="underline" href="${escapeHtml(getLocalizedPath(r.path, locale))}">${escapeHtml(
          getRouteTitle(locale, r.key)
        )}</a></li>`
    )
    .join('\n            ');

  return `
      <main id="main-content" class="container min-h-screen px-4 sm:px-6 lg:px-8 py-8">
        <header class="mx-auto max-w-3xl text-center">
          <a class="underline text-sm" href="${escapeHtml(homePath)}">${escapeHtml(
    t(locale, 'playground.prerenderBackHome')
  )}</a>
          <h1 class="mt-3 text-3xl sm:text-4xl font-bold tracking-tight">${escapeHtml(
            t(locale, 'playground.prerenderTitle')
          )}</h1>
          <p class="mt-3 text-sm sm:text-base text-muted-foreground">${escapeHtml(t(locale, 'playground.prerenderLead'))}</p>
        </header>
        <section class="mx-auto max-w-3xl mt-8 rounded-xl border bg-card p-6">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'playground.prerenderGuidesHeading'))}</h2>
          <ul class="mt-4 space-y-2 text-sm">
            ${guideListHtml}
            <li><a class="underline" href="${escapeHtml(gdbPath)}">${escapeHtml(t(locale, 'gdb.pageTitle'))}</a></li>
            <li><a class="underline" href="${escapeHtml(valgrindPath)}">${escapeHtml(t(locale, 'valgrind.pageTitle'))}</a></li>
            <li><a class="underline" href="${escapeHtml(gitoryxPath)}">${escapeHtml(t(locale, 'gitoryx.pageTitle'))}</a></li>
          </ul>
        </section>
      </main>`;
};

const buildLandingMarkup = (route, locale) => {
  const config = LANDING_ROUTE_CONFIG[route.key];
  const homePath = getLocalizedPath('/', locale);
  const highlights = t(locale, `landingPages.${route.key}.highlights`, []);
  const steps = t(locale, `landingPages.${route.key}.steps`, []);
  const featuredSteps = steps.slice(0, 3);
  const faqs = t(locale, `landingPages.${route.key}.faq`, []);
  const relatedLinks = config.related
    .map((target) => {
      const targetRoute = ROUTES.find((routeItem) => routeItem.key === target);
      const href = targetRoute ? getLocalizedPath(targetRoute.path, locale) : getLocalizedPath('/', locale);

      return `
            <a class="group block rounded-2xl border border-border/60 bg-background/80 p-4 transition-all duration-200" href="${escapeHtml(href)}">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="font-medium leading-snug">${escapeHtml(getRouteTitle(locale, target))}</p>
                  <p class="mt-1 text-sm text-muted-foreground leading-relaxed">${escapeHtml(getRouteDescription(locale, target))}</p>
                </div>
                <span class="mt-1 text-sm text-muted-foreground">↗</span>
              </div>
            </a>`;
    })
    .join('');

  return `
      <div class="container relative min-h-screen max-w-full px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8">
        <header class="mb-8 sm:mb-10">
          <div class="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <a class="inline-flex items-center justify-center gap-2 text-sm text-primary hover:underline sm:justify-start" href="${escapeHtml(homePath)}">
              <span>←</span>
              <span>${escapeHtml(t(locale, 'common.backToHome', 'Back to Home'))}</span>
            </a>
            <div class="h-10 w-[92px] self-center rounded-md border border-input bg-background" aria-hidden="true"></div>
          </div>
        </header>

        <main class="mx-auto max-w-6xl space-y-8">
          <section class="relative overflow-hidden rounded-[32px] border border-border/60 bg-card/95 shadow-sm">
            <div class="relative grid gap-8 px-5 py-6 sm:px-8 sm:py-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-10">
              <div class="flex flex-col justify-center">
                <div class="inline-flex max-w-full items-center gap-2 self-start rounded-full border border-border/60 bg-background/80 px-4 py-1.5 text-foreground shadow-sm">
                  <span class="text-xs font-medium uppercase tracking-[0.18em] sm:text-sm">${escapeHtml(t(locale, `landingPages.${route.key}.eyebrow`))}</span>
                </div>
                <h1 class="mt-5 max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl md:text-5xl">${escapeHtml(t(locale, `landingPages.${route.key}.heroTitle`))}</h1>
                <p class="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">${escapeHtml(t(locale, `landingPages.${route.key}.heroDescription`))}</p>
                <div class="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <a class="inline-flex w-full items-center justify-center gap-2 rounded-full border border-border/80 bg-foreground px-6 py-3 text-sm font-medium text-background shadow-sm sm:w-auto" href="${escapeHtml(config.primaryHref(locale))}">${escapeHtml(t(locale, `landingPages.${route.key}.primaryCta`))}<span>→</span></a>
                  <a class="inline-flex w-full items-center justify-center rounded-full border border-border/80 bg-background/80 px-6 py-3 text-sm sm:w-auto" href="${escapeHtml(getLocalizedPath(config.secondaryPath, locale))}">${escapeHtml(t(locale, `landingPages.${route.key}.secondaryCta`))}</a>
                </div>
                <div class="mt-6 flex flex-wrap gap-2">
                  ${highlights
                    .map(
                      (highlight, index) => `
                  <div class="inline-flex max-w-full items-center gap-2 rounded-full border border-border/70 bg-background/80 px-3 py-2 text-left text-xs text-muted-foreground shadow-sm sm:text-sm">
                    <span class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border/60 bg-card text-[11px] font-semibold text-foreground">${index + 1}</span>
                    <span class="leading-relaxed">${escapeHtml(highlight)}</span>
                  </div>`
                    )
                    .join('')}
                </div>
              </div>

              <div class="relative">
                ${buildHeroPictureMarkup(route.key, locale)}
                <div class="relative rounded-[28px] border border-border/70 bg-background/90 p-4 shadow-sm sm:p-5">
                  <div class="flex items-center justify-between gap-3 border-b border-border/60 pb-4">
                    <div>
                      <p class="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">${escapeHtml(t(locale, `landingPages.${route.key}.stepsTitle`))}</p>
                      <p class="mt-1 text-sm text-muted-foreground">${escapeHtml(t(locale, `landingPages.${route.key}.primaryCta`))}</p>
                    </div>
                    <div class="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-border/60 bg-card shadow-sm">•</div>
                  </div>
                  <div class="mt-4 space-y-3">
                    ${featuredSteps
                      .map(
                        (step, index) => `
                    <div class="rounded-2xl border border-border/70 bg-card/80 p-4">
                      <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0">
                          <p class="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">${String(index + 1).padStart(2, '0')}</p>
                          <h2 class="mt-2 text-base font-semibold leading-snug sm:text-lg">${escapeHtml(step.title)}</h2>
                          <p class="mt-2 text-sm leading-relaxed text-muted-foreground">${escapeHtml(step.description)}</p>
                        </div>
                        <span class="mt-1 text-sm text-muted-foreground">↗</span>
                      </div>
                    </div>`
                      )
                      .join('')}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            ${highlights
              .map(
                (highlight, index) => `
            <article class="relative overflow-hidden rounded-xl border border-border/60 bg-card/90 p-6 shadow-sm">
              <div class="absolute inset-x-0 top-0 h-1 bg-border"></div>
              <div class="absolute -right-4 -top-6 text-6xl font-semibold tracking-tight text-muted-foreground/10">${String(index + 1).padStart(2, '0')}</div>
              <div class="relative">
                <div class="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-border/60 bg-background text-foreground shadow-sm">✓</div>
                <h2 class="pt-2 text-lg font-semibold leading-snug">${escapeHtml(highlight)}</h2>
              </div>
            </article>`
              )
              .join('')}
          </section>

          <section class="rounded-[28px] border border-border/60 bg-muted/25 p-5 shadow-sm sm:p-6 lg:p-8">
            <div class="mb-6 flex flex-col gap-2 text-center sm:text-left">
              <p class="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">${escapeHtml(t(locale, `landingPages.${route.key}.eyebrow`))}</p>
              <h2 class="text-2xl font-bold tracking-tight">${escapeHtml(t(locale, `landingPages.${route.key}.stepsTitle`))}</h2>
            </div>
            <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              ${steps
                .map(
                  (step, index) => `
              <article class="relative h-full overflow-hidden rounded-xl border border-border/60 bg-background/90 shadow-sm">
                <div class="absolute inset-x-0 top-0 h-1 bg-border"></div>
                <div class="p-6">
                  <div class="flex items-center justify-between gap-3">
                    <span class="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">${String(index + 1).padStart(2, '0')}</span>
                    <div class="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-card text-xs font-semibold text-foreground">${index + 1}</div>
                  </div>
                  <h3 class="mt-3 text-lg font-semibold leading-snug">${escapeHtml(step.title)}</h3>
                  <p class="mt-2 text-sm text-muted-foreground leading-relaxed">${escapeHtml(step.description)}</p>
                </div>
              </article>`
                )
                .join('')}
            </div>
          </section>

          <section class="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
            <article class="overflow-hidden rounded-xl border border-border/60 bg-card/95 shadow-sm">
              <div class="h-1 w-full bg-border"></div>
              <div class="p-6">
                <h2 class="text-xl font-semibold">${escapeHtml(t(locale, `landingPages.${route.key}.faqTitle`))}</h2>
                <dl class="mt-4 space-y-4">
                  ${faqs
                    .map(
                      (faq) => `
                  <div>
                    <dt class="font-medium">${escapeHtml(faq.q)}</dt>
                    <dd class="mt-2 text-sm text-muted-foreground leading-relaxed">${escapeHtml(faq.a)}</dd>
                  </div>`
                    )
                    .join('')}
                </dl>
              </div>
            </article>

            <article class="overflow-hidden rounded-xl border border-border/60 bg-card/95 shadow-sm">
              <div class="h-1 w-full bg-border"></div>
              <div class="p-6">
                <h2 class="text-xl font-semibold">${escapeHtml(t(locale, `landingPages.${route.key}.relatedTitle`))}</h2>
                <p class="mt-2 text-sm text-muted-foreground">${escapeHtml(t(locale, `landingPages.${route.key}.relatedDescription`))}</p>
                <div class="mt-4 space-y-3">
                  ${relatedLinks}
                </div>
              </div>
            </article>
          </section>
        </main>
      </div>`;
};

const buildGitoryxMarkup = (locale) => {
  const homePath = getLocalizedPath('/', locale);
  const playgroundPath = getLocalizedPath('/playground', locale);
  const cheatItems = gitoryxGuide.commands
    .map((row) => {
      const visual = t(locale, `gitoryx.cheatsheet.items.${row.key}`);
      return visual
        ? `<li><code>${escapeHtml(row.cli)}</code> · ${escapeHtml(visual)}</li>`
        : '';
    })
    .filter(Boolean)
    .join('\n            ');
  const pathSteps = gitoryxGuide.steps
    .map((step) => `<li>
      <h3 class="font-semibold">${escapeHtml(t(locale, `gitoryx.start.steps.${step}.title`))}</h3>
      <p>${escapeHtml(t(locale, `gitoryx.start.steps.${step}.body`))}</p>
      ${step === 'clone' ? `<code class="break-all">${escapeHtml(gitoryxGuide.practiceRepo)}</code>` : ''}
    </li>`)
    .join('');
  const faqItems = [1, 2, 3, 4]
    .map(
      (n) => `
            <div>
              <dt class="font-medium">${escapeHtml(t(locale, `gitoryx.faq.q${n}`))}</dt>
              <dd class="mt-2 text-sm text-muted-foreground">${escapeHtml(t(locale, `gitoryx.faq.a${n}`))}</dd>
            </div>`
    )
    .join('');

  return `
      <main class="container min-h-screen px-4 sm:px-6 lg:px-8 py-8">
        <header class="mx-auto max-w-3xl rounded-xl border border-border/60 bg-surface-warm p-5 dark:bg-muted/20 sm:p-8">
          <a class="underline text-sm" href="${escapeHtml(homePath)}">${escapeHtml(t(locale, 'common.backToHome', 'Back to Home'))}</a>
          <h1 class="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">${escapeHtml(t(locale, 'gitoryx.start.headline'))}</h1>
          <p class="mt-3 text-sm sm:text-base text-muted-foreground">${escapeHtml(t(locale, 'gitoryx.start.summary'))}</p>
        </header>
        <figure class="mx-auto mt-6 max-w-3xl">
          <picture class="block overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <source type="image/webp" srcset="/guides/gitoryx/commit-graph-light-sm.webp 800w, /guides/gitoryx/commit-graph-light.webp 1241w, /guides/gitoryx/commit-graph-light-2x.webp 2482w" sizes="(min-width: 1200px) 630px, (min-width: 768px) 54vw, calc(100vw - 2rem)">
            <img src="/guides/gitoryx/commit-graph-light.png" alt="${escapeHtml(t(locale, 'gitoryx.start.screenshotAlt'))}" class="h-auto w-full" width="1241" height="789" fetchpriority="high">
          </picture>
        </figure>
        <section id="practice" class="mx-auto max-w-3xl mt-8 rounded-xl border bg-card p-6">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'gitoryx.start.practiceTitle'))}</h2>
          <p class="mt-2 text-sm text-muted-foreground">${escapeHtml(t(locale, 'gitoryx.start.practiceLead'))}</p>
        </section>
        <section id="quick-start" class="mx-auto max-w-3xl mt-8 rounded-xl border bg-card p-6">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'gitoryx.start.title'))}</h2>
          <p class="mt-2 text-sm text-muted-foreground">${escapeHtml(t(locale, 'gitoryx.start.lead'))}</p>
          <p class="mt-4 text-sm"><a class="underline" href="${escapeHtml(gitoryxGuide.downloadUrl)}">${escapeHtml(t(locale, 'gitoryx.start.download'))}</a></p>
          <ol class="mt-4 list-decimal pl-5 space-y-4 text-sm">${pathSteps}</ol>
          <aside class="mt-6 rounded-2xl bg-sheet-dark p-5 text-white">
            <h3 class="font-semibold">${escapeHtml(t(locale, 'gitoryx.offer.title'))}</h3>
            <p class="mt-2 text-sm">${escapeHtml(t(locale, 'gitoryx.offer.benefit'))}</p>
            <p class="mt-4 text-sm font-semibold text-slate-200">${escapeHtml(t(locale, 'gitoryx.offer.terms'))}</p>
            <code class="mt-2 inline-block select-all rounded-lg border border-slate-500 bg-slate-800 px-4 py-2 font-mono text-2xl font-semibold tracking-wide text-white sm:text-3xl">${escapeHtml(gitoryxGuide.promoCode)}</code>
            <p class="mt-2 text-sm">${escapeHtml(t(locale, 'gitoryx.offer.disclosure'))}</p>
            <p class="mt-4 text-sm"><a class="inline-flex min-h-11 items-center rounded-lg bg-orange-brand px-4 py-2 font-semibold text-white hover:bg-orange-brand-hover" rel="sponsored" href="${escapeHtml(gitoryxGuide.proUrl)}">${escapeHtml(t(locale, 'gitoryx.offer.cta'))}</a></p>
          </aside>
        </section>
        <section class="mx-auto max-w-3xl mt-8 rounded-xl border bg-card p-6">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'gitoryx.cheatsheet.title'))}</h2>
          <ul class="mt-4 space-y-2 text-sm text-muted-foreground">${cheatItems}</ul>
          <p class="mt-4 text-sm"><a class="underline" href="${escapeHtml(playgroundPath)}">${escapeHtml(t(locale, 'gitoryx.try.backPlayground'))}</a></p>
        </section>
        <section class="mx-auto max-w-3xl mt-8 rounded-xl border bg-card p-6">
          <h2 class="text-xl font-semibold">${escapeHtml(t(locale, 'gitoryx.faqTitle'))}</h2>
          <dl class="mt-4 space-y-4">
            ${faqItems}
          </dl>
        </section>
      </main>`;
};

const buildRouteMarkup = (route, locale) => {
  switch (route.key) {
    case 'gdb':
      return buildGdbMarkup(locale);
    case 'valgrind':
      return buildValgrindMarkup(locale);
    case 'gitoryx':
      return buildGitoryxMarkup(locale);
    case 'home':
      return buildHomeMarkup(locale);
    case 'playground':
      return buildPlaygroundMarkup(locale);
    default:
      return buildLandingMarkup(route, locale);
  }
};

const addCriticalPreloads = (template, routeKey) => {
  const parts = [];
  const heroSrc = LANDING_HERO_IMAGES[routeKey];
  const mobileHeroSrc = LANDING_HERO_MOBILE_IMAGES[routeKey];
  if (heroSrc) {
    const imageSrcSet = mobileHeroSrc ? `${mobileHeroSrc} 960w, ${heroSrc} 1200w` : `${heroSrc} 1200w`;
    parts.push(
      `\n    <link rel="preload" href="${mobileHeroSrc || heroSrc}" as="image" type="image/webp" imagesrcset="${imageSrcSet}" imagesizes="(min-width: 1024px) min(42vw, 720px), 100vw" fetchpriority="high">`
    );
  }
  if (routeKey === 'gitoryx') {
    // The Gitoryx screenshot is the LCP element but is rendered client-side, so the
    // browser would only discover it after JS runs. Preload it with the same srcset/sizes.
    parts.push(
      `\n    <link rel="preload" href="/guides/gitoryx/commit-graph-light-sm.webp" as="image" type="image/webp" imagesrcset="/guides/gitoryx/commit-graph-light-sm.webp 800w, /guides/gitoryx/commit-graph-light.webp 1241w, /guides/gitoryx/commit-graph-light-2x.webp 2482w" imagesizes="(min-width: 1200px) 630px, (min-width: 768px) 54vw, calc(100vw - 2rem)" fetchpriority="high">`
    );
  }
  const assetsDir = path.join(DIST_DIR, 'assets');
  if (fs.existsSync(assetsDir)) {
    const files = fs.readdirSync(assetsDir);
    const mainCss = files.find((f) => f.startsWith('index-') && f.endsWith('.css'));
    if (mainCss) {
      parts.push(`\n    <link rel="preload" href="/assets/${mainCss}" as="style">`);
    }
    if (routeKey === 'playground') {
      const indexCss = files.find((f) => f.startsWith('Index-') && f.endsWith('.css'));
      if (indexCss && indexCss !== mainCss) {
        parts.push(`\n    <link rel="preload" href="/assets/${indexCss}" as="style">`);
      }
    }
  }
  // Preload the route's JS chunk graph so the lazy page mounts without a fetch
  // waterfall (the hero/LCP element paints sooner).
  for (const href of getRouteChunkPreloads(routeKey)) {
    parts.push(`\n    <link rel="modulepreload" href="${href}" crossorigin>`);
  }
  if (parts.length === 0) {
    return template;
  }
  const injection = parts.join('');
  if (/<meta name="viewport"[^>]*>/.test(template)) {
    return template.replace(
      /(<meta name="viewport"[^>]*>)/,
      `$1${injection}`
    );
  }
  return template.replace('</head>', `${injection}\n  </head>`);
};

const injectRouteIntoTemplate = (template, route, locale) =>
  addCriticalPreloads(template, route.key)
    .replace(/<html lang="[^"]*">/, `<html lang="${locale}">`)
    .replace(
      /<!-- SEO_START -->[\s\S]*?<!-- SEO_END -->/,
      `<!-- SEO_START -->\n${buildSeoBlock(route, locale)}\n    <!-- SEO_END -->`
    )
    .replace(
      /<!-- STRUCTURED_DATA_START -->[\s\S]*?<!-- STRUCTURED_DATA_END -->/,
      `<!-- STRUCTURED_DATA_START -->\n${buildStructuredData(route, locale)}\n    <!-- STRUCTURED_DATA_END -->`
    )
    .replace('<!-- APP_HTML -->', buildRouteMarkup(route, locale));

// The home LCP is the hero paragraph, painted before any stylesheet arrives. With
// its font inline, that first paint already has the final size, so React replacing
// the paragraph later does not register a new, later LCP.
const inlineHeroFont = (html) => {
  const font = fs.readFileSync(require.resolve('@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2'));
  // At the end of <head>: <meta charset> must stay within the first 1024 bytes.
  return html.replace(
    '</head>',
    `<style>@font-face{font-family:"DM Sans";font-style:normal;font-weight:400;font-display:block;src:url(data:font/woff2;base64,${font.toString('base64')}) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}</style></head>`
  );
};

const writeHtmlFile = (relativePath, html) => {
  const normalizedPath = relativePath.replace(/^\/+/, '');
  const targetFile = relativePath === '/' ? INDEX_FILE : path.join(DIST_DIR, normalizedPath, 'index.html');
  fs.mkdirSync(path.dirname(targetFile), { recursive: true });
  fs.writeFileSync(targetFile, html);
};

const buildAdminHtml = (template) =>
  template
    .replace(/<html lang="[^"]*">/, '<html lang="en">')
    .replace(
      /<!-- SEO_START -->[\s\S]*?<!-- SEO_END -->/,
      `<!-- SEO_START -->\n    <title data-rh="true">Game4Git Admin</title>\n    <meta data-rh="true" name="description" content="Game4Git admin area." />\n    <meta data-rh="true" name="robots" content="noindex, nofollow" />\n    <link data-rh="true" rel="canonical" href="${SITE_URL}/admin/" />\n    <!-- SEO_END -->`
    )
    .replace(/<!-- STRUCTURED_DATA_START -->[\s\S]*?<!-- STRUCTURED_DATA_END -->/, '<!-- STRUCTURED_DATA_START -->\n    <!-- STRUCTURED_DATA_END -->')
    .replace(
      '<!-- APP_HTML -->',
      `
      <main class="container min-h-screen px-4 sm:px-6 lg:px-8 py-8 flex items-center justify-center">
        <section class="max-w-lg rounded-xl border bg-card p-6 text-center">
          <h1 class="text-3xl font-bold tracking-tight">Game4Git Admin</h1>
          <p class="mt-3 text-sm text-muted-foreground">Administration area for Game4Git.</p>
        </section>
      </main>`
    );

// Inlines above-the-fold critical CSS and makes the full stylesheet load
// non-blocking (preload→swap). Removes the render-blocking CSS request without
// FOUC. Falls back to the original HTML if extraction fails, so the build is
// never broken by it.
const inlineCriticalCss = async (beasties, html) => {
  try {
    return await beasties.process(html);
  } catch (error) {
    console.warn('  ⚠️  beasties skipped a page:', error && error.message);
    return html;
  }
};

const prerender = async () => {
  if (!fs.existsSync(INDEX_FILE)) {
    throw new Error(`Missing build output: ${INDEX_FILE}`);
  }

  const template = fs.readFileSync(INDEX_FILE, 'utf8');
  const beasties = new Beasties({
    path: DIST_DIR,
    publicPath: '/',
    preload: 'swap',
    pruneSource: false,
    logLevel: 'silent',
  });

  for (const route of ROUTES) {
    for (const locale of LOCALES) {
      const outputPath = getLocalizedPath(route.path, locale);
      const html = injectRouteIntoTemplate(template, route, locale);
      const page = await inlineCriticalCss(beasties, html);
      writeHtmlFile(outputPath, route.key === 'home' ? inlineHeroFont(page) : page);
    }
  }

  writeHtmlFile('/admin', await inlineCriticalCss(beasties, buildAdminHtml(template)));
  console.log('✅ Prerender generated (critical CSS inlined, route chunks preloaded).');
};

prerender().catch((error) => {
  console.error('❌ Prerender failed:', error);
  process.exit(1);
});
