/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:5288/api/:path*",
      },
      {
        source: "/hubs/:path*",
        destination: "http://localhost:5288/hubs/:path*",
      },
    ];
  },
};

export default nextConfig;
