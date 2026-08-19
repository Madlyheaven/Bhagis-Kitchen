/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === "production";

const nextConfig = {
  // Only enforce static export during production builds.
  // In dev mode, leaving this unset allows unknown dynamic routes to fall
  // through to the 404 page instead of showing the "missing generateStaticParams"
  // error overlay.
  ...(isProd ? { output: "export" } : {}),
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
