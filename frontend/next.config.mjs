/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  staticPageGenerationTimeout: 180, // seconds (default 60)
  async rewrites() {
    return [
      {
        source: "/top-10-boarding-schools-in-india",
        destination: "/schools?type=Boarding+School",
      },
    ];
  },
};

export default nextConfig;
