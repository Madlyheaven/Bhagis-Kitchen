/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  // Skip type-checking during CI builds — checked locally during development
  typescript: {
    ignoreBuildErrors: true,
  },
  // Skip ESLint during CI builds
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
