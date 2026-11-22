import path from 'path';

import type { NextConfig } from 'next';

import createNextIntlPlugin from 'next-intl/plugin';

import { isIndexingAllowed } from './src/shared/config/indexing';

const withNextIntl = createNextIntlPlugin('./src/shared/i18n/request.ts');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      // Baseline hardening for every response: no framing (clickjacking of the sign-in and
      // account forms), no MIME sniffing, no full URLs leaking to other sites in `Referer`
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
      // Logo sprite drawn on every page (`LOGO_SPRITE_URL`): reused for a day,
      // then served stale while revalidating, so the logo never waits on a
      // revalidation request (public files default to `max-age=0`)
      {
        source: '/images/logo-sprite.svg',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      // Pre-launch: `noindex` on every response (pages, images, PDFs) until
      // ALLOW_INDEXING=true — overrides page-level `robots` metadata
      ...(isIndexingAllowed
        ? []
        : [
            {
              source: '/:path*',
              headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
            },
          ]),
    ];
  },
  // Enables 'use cache' / cacheLife / cacheTag and Partial Prerendering
  cacheComponents: true,
  productionBrowserSourceMaps: false,
  // Info pages read Markdown via fs at runtime (cache revalidation) — ship it with the server output
  outputFileTracingIncludes: {
    '/[lang]/info/[infoSlug]': ['./dictionaries/**/*.md'],
  },
  images: {
    formats: ['image/avif', 'image/webp'], // AVIF стискає ще краще за WebP
    deviceSizes: [375, 640, 750, 828, 1080, 1200, 1440, 1920, 2048],
    qualities: [75, 90],
    // 31 days instead of the 4h default: optimized variants of static assets
    // are re-generated far less often. Replace a changed image under a new
    // file name (CMS uploads get unique URLs anyway)
    minimumCacheTTL: 2678400,
    // Public Supabase Storage bucket (CMS uploads), host from env
    remotePatterns: process.env.MEDIA_PUBLIC_HOST
      ? [
          {
            protocol: 'https',
            hostname: process.env.MEDIA_PUBLIC_HOST,
            pathname: '/storage/v1/object/public/**',
          },
        ]
      : [],
  },
  allowedDevOrigins: [
    'localhost:3000',
    '172.19.16.1:3000',
    '*.devtunnels.ms',
    '2ks38grh-3000.euw.devtunnels.ms',
  ],

  experimental: {
    serverSourceMaps: false,
    serverActions: {
      allowedOrigins: [
        'localhost:3000',
        '172.19.16.1:3000',
        '2ks38grh-3000.euw.devtunnels.ms',
        '*.devtunnels.ms',
        '*.euw.devtunnels.ms',
      ],
    },
  },

  logging: {
    browserToTerminal: true,
    // Dev logs every Server Action call with its arguments, i.e. passwords in plain text, in
    // the terminal and in .next/dev/logs: never
    serverFunctions: false,
  },

  turbopack: {
    // resolveAlias: {
    //   '@/*': './src/*',
    // },
    rules: {
      '*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js',
      },
    },
  },

  webpack(config) {
    // Якщо Turbopack не використовується, налаштовуємо Webpack
    if (!process.env.NEXT_PRIVATE_TURBO) {
      // 2. Робимо аліас ідентичним за логікою
      config.resolve.alias['@'] = path.resolve(__dirname, 'src');

      // Додаємо лоадер для SVG
      config.module.rules.push({
        test: /\.svg$/,
        use: ['@svgr/webpack'],
      });
    }

    return config;
  },
};

export default withNextIntl(nextConfig);
