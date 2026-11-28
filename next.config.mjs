import { withPayload } from "@payloadcms/next/withPayload";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Removes the "X-Powered-By: Next.js" header.
  poweredByHeader: false,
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
        ],
      },
    ];
  },
};

export default withPayload(nextConfig);
