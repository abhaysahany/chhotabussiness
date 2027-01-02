/**
 * Single source of truth for public page SEO.
 * Used at runtime by RouteSeo and at build time by scripts/prerender.mjs.
 */
export const SITE_URL = 'https://www.vyaparadnet.com';

/** Pages search engines should index. `file` is the HTML file emitted into dist/. */
export const INDEXABLE_PAGES = [
  {
    path: '/',
    file: 'index.html',
    prerenderBody: true,
    title: 'Vyapar Adnet – Build Your Business Network From WhatsApp Groups',
    description:
      'Turn your WhatsApp Groups into a business network with Vyapar AdNET. Promote real businesses and earn performance-based commissions. No joining fee.',
  },
  {
    path: '/register',
    file: 'register.html',
    title: 'Register Free as a Partner | Vyapar AdNET',
    description:
      'Create your Vyapar AdNET partner account with no joining fee. Promote real businesses in your WhatsApp Groups and social media communities.',
  },
  {
    path: '/login',
    file: 'login.html',
    title: 'Partner Login | Vyapar AdNET',
    description:
      'Log in to your Vyapar AdNET partner account to manage your business network, promotions, commissions and payouts.',
  },
  {
    path: '/privacy',
    file: 'privacy.html',
    prerenderBody: true,
    title: 'Privacy Policy | Vyapar AdNET',
    description:
      'Read how Vyapar AdNET collects, uses, stores and protects the personal information of its partners, businesses and website visitors.',
  },
  {
    path: '/terms',
    file: 'terms.html',
    prerenderBody: true,
    title: 'Terms & Conditions | Vyapar AdNET',
    description:
      'Read the terms and conditions that apply to partners, businesses and visitors using the Vyapar AdNET platform and services.',
  },
  {
    path: '/disclaimer',
    file: 'disclaimer.html',
    prerenderBody: true,
    title: 'Disclaimer | Vyapar AdNET',
    description:
      'Important information about using Vyapar AdNET, including how performance-based commissions work and the limits of our responsibility.',
  },
];

/** Title for everything else: dashboard, member profiles, referral links, 404. */
export const DEFAULT_TITLE = 'Vyapar AdNET – Social Advertising Network';

export function normalizePath(pathname) {
  return (pathname || '/').replace(/\/+$/, '') || '/';
}

export function getIndexablePage(pathname) {
  const path = normalizePath(pathname);
  return INDEXABLE_PAGES.find((page) => page.path === path) || null;
}

export function getCanonicalUrl(page) {
  return `${SITE_URL}${page.path}`;
}
