import { describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/site";
import { TOOLS, toolPath } from "@/lib/tools";

describe("robots and sitemap", () => {
  it("use the suite's live origin", () => {
    expect(SITE_URL).toBe("https://devtools.bookchaowalit.com");
    expect(robots()).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` });
  });

  it("list the catalog and all 17 tool routes", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toEqual([`${SITE_URL}/`, ...TOOLS.map((tool) => `${SITE_URL}${toolPath(tool)}`)]);
    expect(urls).toHaveLength(18);
  });
});

describe("tool Open Graph", () => {
  it("gives every tool page its own og:url, since a page openGraph replaces the root one", async () => {
    const { toolOpenGraph, SUITE_NAME, OG_IMAGE } = await import("@/lib/site");
    expect(toolOpenGraph("base64", "Base64", "Encode text.")).toEqual({
      type: "website", siteName: SUITE_NAME, title: `Base64 | ${SUITE_NAME}`, description: "Encode text.", url: "/base64", images: [OG_IMAGE],
    });
    for (const tool of TOOLS) {
      const layout = await import(`@/app/(tools)/${tool.slug}/layout`);
      expect(layout.metadata.openGraph.url).toBe(`/${tool.slug}`);
      expect(layout.metadata.openGraph.images).toEqual([OG_IMAGE]);
    }
  });
});

describe("social card", () => {
  it("announces the 1200x630 card only for a public https origin", async () => {
    const { isShareableOrigin, OG_IMAGE, SOCIAL_CARD } = await import("@/lib/site");
    expect(isShareableOrigin("https://example.com")).toBe(true);
    expect(isShareableOrigin("http://example.com")).toBe(false);
    expect(isShareableOrigin("https://localhost:3000")).toBe(false);
    expect(isShareableOrigin("https://127.0.0.1")).toBe(false);
    expect(OG_IMAGE).toMatchObject({ url: "/og.png", width: 1200, height: 630 });
    expect(SOCIAL_CARD.twitter).toEqual({ card: "summary_large_image", images: ["/og.png"] });
  });
});

describe("root layout metadata", () => {
  it("leaves twitter title and description to each page, so tool cards keep their own text", async () => {
    vi.doMock("next/font/google", () => ({ Inter: () => ({ variable: "--font-wb" }) }));
    const { metadata } = await import("../app/layout");
    expect(metadata.twitter).toEqual({ card: "summary_large_image", images: ["/og.png"] });
  });
});
