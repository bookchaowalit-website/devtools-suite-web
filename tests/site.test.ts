import { describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/site";
import { TOOLS, toolPath } from "@/lib/tools";

// Drops the AI training opt-out rule (the first rule, ai-training-opt-out) so the assertions
// below keep checking the site's own robots rules; the opt-out itself is tested at the end.
function stripAiOptOut<T extends { rules?: unknown }>(result: T): T {
  const rules = (Array.isArray(result.rules) ? result.rules : [result.rules]).slice(1);
  return { ...result, rules: rules.length === 1 ? rules[0] : rules } as T;
}


describe("robots and sitemap", () => {
  it("use the suite's live origin", () => {
    expect(SITE_URL).toBe("https://devtools.bookchaowalit.com");
    expect(stripAiOptOut(robots())).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` });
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
    vi.doMock("next/font/google", () => ({ Archivo: () => ({ variable: "--font-wb" }), Space_Mono: () => ({ variable: "--font-wb-mono" }) }));
    const { metadata } = await import("../app/layout");
    expect(metadata.twitter).toEqual({ card: "summary_large_image", images: ["/og.png"] });
  });
});

describe("AI training opt-out (ai-training-opt-out)", () => {
  it("puts the training-crawler rule first and leaves search engines and AI assistants out of it", async () => {
    const { default: robotsRoute } = await import("@/app/robots");
    const result = robotsRoute();
    const first = (result.rules as { userAgent?: string | string[]; disallow?: string | string[] }[])[0];
    expect(first.disallow).toBe("/");
    expect(first.userAgent).toEqual(expect.arrayContaining(["GPTBot", "CCBot", "Google-Extended", "Applebot-Extended"]));
    for (const bot of ["Googlebot", "Bingbot", "Applebot", "ChatGPT-User", "OAI-SearchBot", "Claude-User"]) {
      expect(first.userAgent).not.toContain(bot);
    }
  });
});
