/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === "production";

const nextConfig = {
  // Only enforce static export during production builds.
  // In dev mode, leaving this unset allows unknown dynamic routes to fall
  // through to the 404 page instead of showing the "missing generateStaticParams"
  // error overlay.
  ...(isProd ? { output: "export" } : {}),
  ...(!isProd ? {
    async rewrites() {
      const port = process.env.BHAGI_API_PORT ?? "8787";
      return [{ source: "/api/:path*", destination: `http://127.0.0.1:${port}/api/:path*` }];
    },
  } : {}),
  images: {
    unoptimized: true,
  },
  // Skip type-checking during CI builds — checked locally during development
  typescript: {
    ignoreBuildErrors: true,
  },

};

export default nextConfig;
