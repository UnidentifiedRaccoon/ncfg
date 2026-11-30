import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === 'development';
const isPreview = process.env.DEPLOY_ENV === 'preview';

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingIncludes: {
    '/api/website-consultant': ['./features/website-consultant/materials.md'],
    '/api/experiments/website-consultant': ['./features/website-consultant/materials.md'],
  },
  skipTrailingSlashRedirect: true,
  async headers() {
    const headers = [
      {
        source: '/docs/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/storybook/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/experiments/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/_next/image',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];

    if (!isPreview) {
      return headers;
    }

    // Prevent search engines from indexing ephemeral PR preview deployments.
    return [
      ...headers,
      {
        source: '/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/storybook/',
          destination: '/storybook/index.html',
        },
      ],
    };
  },
  images: {
    // Keep unoptimized in dev for faster iteration.
    unoptimized: isDev,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'drive.google.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**',
      },
      // Yandex Cloud Object Storage
      {
        protocol: 'https',
        hostname: 'storage.yandexcloud.net',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '*.storage.yandexcloud.net',
        pathname: '/**',
      },
      // Cloud.ru exposes anonymous object reads through its global endpoint.
      {
        protocol: 'https',
        hostname: 'global.s3.cloud.ru',
        pathname: '/ncfg-media-69340acf/**',
      },
    ],
  },
};

export default nextConfig;
