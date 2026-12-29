import type { NextConfig } from "next";
import { SUBDOMAIN_REDIRECTS } from "./lib/redirects";

// The suite's canonical host. Former standalone tool subdomains are attached to
// this project and redirect permanently to their route here.
const SUITE_ORIGIN = "https://devtools.bookchaowalit.com";

// File names in public/fonts hold a content hash (app/fonts.css).
const FONT_CACHE = {
  source: "/fonts/:file*",
  headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
};

const nextConfig: NextConfig = {
  async headers() {
    return [FONT_CACHE];
  },
  async redirects() {
    return Object.entries(SUBDOMAIN_REDIRECTS).map(([host, path]) => ({
      source: "/:path*",
      has: [{ type: "host" as const, value: host }],
      destination: `${SUITE_ORIGIN}${path}`,
      permanent: true,
    }));
  },
};

export default nextConfig;
