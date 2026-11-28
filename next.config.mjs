import { withPayload } from "@payloadcms/next/withPayload";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Removes the "X-Powered-By: Next.js" header.
  poweredByHeader: false,
  // Lets a second build run next to a dev server without sharing its folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",

  // The build has to fit in a small hosting instance (2 GB). By default Next compiles, type-checks
  // and lints at the same time in several processes, and the admin makes that peak very high.
  // Types and lint are checked before pushing (`npm run typecheck`), so the build skips them...
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    // ...compiles with less memory, a little slower...
    webpackMemoryOptimizations: true,
    // ...and uses one worker instead of one per processor core.
    cpus: 1,
    workerThreads: false,
    // ...compiles the server, then the browser code, each in a process that is closed afterwards...
    webpackBuildWorker: true,
    // ...and does not compress the server code, which no visitor downloads.
    serverMinification: false,
  },
  // No build cache written to disk: preparing it doubled the memory peak (about 2 GB, measured,
  // against 1 GB without), and the host starts every build from a fresh copy anyway.
  webpack: (config, { dev }) => {
    if (!dev) config.cache = Object.freeze({ type: "memory" });
    return config;
  },
  // The site has one address. A login started on www would come back from Auth0 on mhhair.fr
  // without its cookie and fail, so www is sent to the bare domain before anything else.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.mhhair.fr" }],
        destination: "https://mhhair.fr/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // No other site may show these pages inside a frame (a hidden frame can steal clicks in the admin).
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          // A file is used as the type the server announces, never guessed from its content.
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // Browsers that came once keep using https for a year, even if someone types http.
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },
};

export default withPayload(nextConfig);
