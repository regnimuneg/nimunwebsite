/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  images: {
    // Every quality value used by <Image quality={...}> in src must be listed here
    qualities: [40, 60, 62, 68, 74, 75, 78, 85],
    formats: ['image/webp'],
  },
  // Next 16.5 otherwise writes an AGENTS.md into the repo when dev starts
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
        ],
      },
    ]
  },
  async redirects() {
    // TODO before going to prod: hide JNIMUN with
    // { source: '/JNIMUN/:path*', destination: '/404', permanent: false }
    return []
  },
}

module.exports = nextConfig
