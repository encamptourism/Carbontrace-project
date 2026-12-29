/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Uploads go through the proxy, which otherwise cuts bodies at 10 MB and gives up after 30 s.
  experimental: { proxyClientMaxBodySize: "110mb", proxyTimeout: 300_000 },
  // Same-origin proxy: no CORS, and the backend's session cookie stays first-party.
  async rewrites() {
    const api = process.env.API_URL || "https://staging.carbontrace.in";
    return [
      { source: "/api/v1/:path*", destination: `${api}/api/v1/:path*` },
      { source: "/uploads/:path*", destination: `${api}/uploads/:path*` }, // files the backend keeps on its own disk
    ];
  },
};

export default nextConfig;
