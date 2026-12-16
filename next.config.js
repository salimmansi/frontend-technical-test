/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets the e2e tests build into their own folder (.next-e2e) without
  // overwriting the .next folder of a running `npm run dev`.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Next.js 15 now uses app directory by default
  // We're keeping pages directory for backward compatibility
  // but can migrate to app directory later
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Modern i18n config
  i18n: {
    locales: ['fr'],
    defaultLocale: 'fr',
  }
}

module.exports = nextConfig
