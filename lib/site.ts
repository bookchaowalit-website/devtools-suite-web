export const SUITE_NAME = "Devtools Workbench";

/** Canonical origin for metadata, robots.txt and sitemap.xml. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://devtools.bookchaowalit.com").replace(/\/$/, "");

/** Shared 1200x630 social card (public/og.png, made with the `art` CLI card template). */
export const OG_IMAGE = { url: "/og.png", width: 1200, height: 630, alt: `${SUITE_NAME} - browser developer tools` } as const;

/** Crawlers cannot fetch an image from a loopback or plain-http origin, so those builds announce no image card. */
export function isShareableOrigin(url: string): boolean {
  const { protocol, hostname } = new URL(url);
  const loopback = hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "[::1]" || /^127\./.test(hostname) || hostname === "0.0.0.0";
  return protocol === "https:" && !loopback;
}

/** Image fields every page's openGraph / twitter metadata spreads in (a small text card when the origin is not shareable). */
export const SOCIAL_CARD = isShareableOrigin(SITE_URL)
  ? { openGraph: { images: [OG_IMAGE] }, twitter: { card: "summary_large_image" as const, images: [OG_IMAGE.url] } }
  : { openGraph: {}, twitter: { card: "summary" as const } };

/**
 * Open Graph for one tool page. Next replaces the root openGraph object when a page sets its own,
 * so this repeats the shared fields and adds the page's own URL (otherwise og:url says "/").
 */
export function toolOpenGraph(slug: string, title: string, description: string) {
  return { type: "website" as const, siteName: SUITE_NAME, title: `${title} | ${SUITE_NAME}`, description, url: `/${slug}`, ...SOCIAL_CARD.openGraph };
}
