import { expect, test } from "@playwright/test";
import { send } from "../http";

// The built server as a whole: what one route says another must serve.

test("every page the sitemap lists is served, and robots.txt points to that sitemap", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  const sitemapAt = /^Sitemap:\s*(\S+)$/im.exec(robots)?.[1];
  expect(sitemapAt).toBeTruthy();
  const served = await request.get(new URL(sitemapAt!).pathname);
  expect(served.status()).toBe(200);
  const pages = [...(await served.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  expect(pages.length).toBeGreaterThan(0);
  for (const page of pages) {
    expect(new URL(page).origin, page).toBe(new URL(sitemapAt!).origin);
    expect((await request.get(new URL(page).pathname)).status(), page).toBe(200);
  }
});

test("every script, style, font and share picture the home page names is served", async ({ request }) => {
  const html = await (await request.get("/")).text();
  const assets = [...new Set([...html.matchAll(/(?:src|href)="(\/(?:_next|fonts)\/[^"]+)"/g)].map((match) => match[1]))];
  expect(assets.some((asset) => asset.split("?")[0].endsWith(".js"))).toBe(true);
  expect(assets.some((asset) => asset.split("?")[0].endsWith(".css"))).toBe(true);
  for (const asset of assets) {
    const response = await request.get(asset.replaceAll("&amp;", "&"));
    expect(response.status(), asset).toBe(200);
    if (asset.startsWith("/fonts/")) expect(response.headers()["cache-control"], asset).toContain("immutable");
  }

  const picture = /property="og:image" content="([^"]+)"/.exec(html)?.[1];
  expect(picture).toBeTruthy();
  const shown = new URL(picture!.replaceAll("&amp;", "&"));
  const response = await request.get(shown.pathname + shown.search);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("image/");
});

test("the home page links every tool the sitemap lists", async ({ request }) => {
  const home = await (await request.get("/")).text();
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const tools = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname).filter((path) => path !== "/");
  expect(tools.length).toBeGreaterThan(10);
  for (const path of tools) expect(home, path).toContain(`href="${path}"`);
});

test("every snippet the MCP route hands out is on the served snippets page", async ({ request }) => {
  const reply = await send(request, "/api/snippets/mcp", { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_all" } });
  const all = JSON.parse((await reply.json()).result.content[0].text) as { title: string }[];
  const html = await (await request.get("/snippets")).text();
  for (const { title } of all) expect(html, title).toContain(title);
});
