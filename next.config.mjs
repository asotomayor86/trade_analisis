/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: { '/api/seed': ['./seed/**'] },
  async rewrites() {
    return [{ source: '/', destination: '/panel.html' }];
  },
};
export default nextConfig;
