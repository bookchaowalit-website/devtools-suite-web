import type { NextConfig } from "next";
import { SUBDOMAIN_REDIRECTS } from "./lib/redirects";

// The suite's canonical host. Former standalone tool subdomains are attached to
// this project and redirect permanently to their route here.
const SUITE_ORIGIN = "https://devtools.bookchaowalit.com";

const nextConfig: NextConfig = {
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        // Only our own sites may show this app in a frame.
        { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://bookchaowalit.com https://*.bookchaowalit.com" },
      ],
    }];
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
