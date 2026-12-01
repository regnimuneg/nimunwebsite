/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  images: {
    qualities: [40, 60, 75, 85],
    formats: ['image/webp'],
  },
  async redirects() {
    // TODO before going to prod: hide JNIMUN with
    // { source: '/JNIMUN/:path*', destination: '/404', permanent: false }
    return []
  },
}

module.exports = nextConfig
