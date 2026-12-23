/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [{ source: '/', destination: '/panel.html' }];
  },
};
export default nextConfig;
