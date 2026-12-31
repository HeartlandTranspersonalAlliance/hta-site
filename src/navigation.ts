import { getPermalink, getBlogPermalink, getAsset } from './utils/permalinks';

export const headerData = {
  links: [
    {
      text: 'About',
      href: getPermalink('/about'),
    },
    {
      text: 'Our Work',
      links: [
        { text: 'Initiatives', href: getPermalink('/initiatives') },
        { text: 'War on Drugs & Restorative Justice', href: getPermalink('/war-on-drugs') },
      ],
    },
    {
      text: 'Board',
      href: getPermalink('/board'),
    },
    {
      text: 'Governance',
      links: [
        { text: 'Bylaws', href: getPermalink('/bylaws') },
        { text: 'Ethical Code of Conduct', href: getPermalink('/code-of-conduct') },
      ],
    },
    {
      text: 'News',
      href: getBlogPermalink(),
    },
    {
      text: 'Contact',
      href: getPermalink('/contact'),
    },
  ],
  actions: [{ variant: 'primary' as const, text: 'Apply for Board', href: getPermalink('/board-app') }],
};

export const footerData = {
  links: [
    {
      title: 'Organization',
      links: [
        { text: 'About HTA', href: getPermalink('/about') },
        { text: 'Board of Directors', href: getPermalink('/board') },
        { text: 'News', href: getBlogPermalink() },
        { text: 'Support HTA', href: getPermalink('/pricing') },
      ],
    },
    {
      title: 'Programs',
      links: [
        { text: 'Our Work', href: getPermalink('/initiatives') },
        { text: 'Services', href: getPermalink('/services') },
        { text: 'KCPIC', href: 'https://kc-psychedelic.com' },
        { text: 'PSKC', href: 'https://psychedelickc.org' },
        { text: 'Safe Journey Sanctum', href: 'https://safejourneysanctum.org' },
      ],
    },
    {
      title: 'Get Involved',
      links: [
        { text: 'Volunteer Application', href: getPermalink('/volunteer-app') },
        { text: 'Board Application', href: getPermalink('/board-app') },
        { text: 'Contact', href: getPermalink('/contact') },
        {
          text: 'Facebook',
          href: 'https://www.facebook.com/profile.php?id=61569597747801',
        },
      ],
    },
  ],
  secondaryLinks: [
    { text: 'Privacy', href: getPermalink('/privacy') },
    { text: 'Terms', href: getPermalink('/terms') },
    { text: 'Bylaws', href: getPermalink('/bylaws') },
    { text: 'Ethical Code of Conduct', href: getPermalink('/code-of-conduct') },
  ],
  socialLinks: [
    {
      ariaLabel: 'Facebook',
      icon: 'tabler:brand-facebook',
      href: 'https://www.facebook.com/profile.php?id=61569597747801',
    },
    {
      ariaLabel: 'GitHub',
      icon: 'tabler:brand-github',
      href: 'https://github.com/HeartlandTranspersonalAlliance/hta-site',
    },
    {
      ariaLabel: 'RSS',
      icon: 'tabler:rss',
      href: getAsset('/rss.xml'),
    },
  ],
  footNote:
    'Heartland Transpersonal Alliance is a registered 501(c)(3) incorporated nonprofit in the State of Missouri.',
};
