import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The site is self-contained. Without this, Next.js treats the repository
  // root as the workspace because of the lockfile there.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
