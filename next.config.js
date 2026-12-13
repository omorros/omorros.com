/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // AVIF first, WebP fallback: same visual quality at a fraction of the JPEG
    // size. Only on Vercel: a local `next start` encoding many AVIFs at once
    // (the browser checks do) can stall and never answer, so local servers
    // serve WebP.
    formats: process.env.VERCEL ? ['image/avif', 'image/webp'] : ['image/webp'],
    // Next 16 only serves the qualities listed here: 75 is the default, the
    // photos ask for 90 and the case study clip posters for 80.
    qualities: [75, 80, 90],
    // No remote hosts: every image lives in public/, so a renamed file or a
    // private repo elsewhere can never break the site.
  },
  // SupConnect, GASLIT and Atlas were removed in December 2026. They were in
  // the sitemap, so old links land on the projects list instead of a 404.
  redirects: async () =>
    ['supconnect', 'gaslit', 'atlas'].map((slug) => ({
      source: `/projects/${slug}`,
      destination: '/projects',
      permanent: true,
    })),
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        {
          key: 'X-DNS-Prefetch-Control',
          value: 'on',
        },
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
        {
          key: 'X-Content-Type-Options',
          value: 'nosniff',
        },
        {
          key: 'X-Frame-Options',
          value: 'SAMEORIGIN',
        },
        {
          key: 'Referrer-Policy',
          value: 'origin-when-cross-origin',
        },
      ],
    },
  ],
}

module.exports = nextConfig
