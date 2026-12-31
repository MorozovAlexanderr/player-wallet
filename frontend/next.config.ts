import type { NextConfig } from 'next';

const apiUrl = process.env.API_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  output: 'standalone',
  rewrites: async () => [
    { source: '/api/:path*', destination: `${apiUrl}/:path*` },
  ],
};

export default nextConfig;
