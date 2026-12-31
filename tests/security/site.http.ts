import { expect, test } from "@playwright/test";
import { open, watch } from "../../e2e/fixtures";
import { send } from "../http";

const FRAME = "frame-ancestors 'self' https://bookchaowalit.com https://*.bookchaowalit.com";

test("pages, data routes, files and the 404 page all carry the security headers", async ({ request }) => {
  for (const path of ["/", "/sitemap.xml", "/fonts/nothing.woff2", "/no-such-page"]) {
    expect((await request.get(path)).headers(), path).toMatchObject({
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "content-security-policy": FRAME,
    });
  }
});

test("no address on this site can be used to send a visitor somewhere else", async ({ request, baseURL }) => {
  const own = [new URL(baseURL!).host, "bookchaowalit.com"];
  const tries = [
    "/more-projects?next=https://evil.example",
    "/more-projects?url=//evil.example",
    "//evil.example/",
    "/%2F%2Fevil.example/",
    "/%5Cevil.example/",
  ];
  for (const path of tries) {
    const response = await request.get(`${baseURL}${path}`, { maxRedirects: 0 });
    const location = response.headers()["location"];
    if (location) expect(own, `${path} -> ${location}`).toContain(new URL(location, baseURL).host);
  }
});

test("the server's own files are not served", async ({ request }) => {
  for (const path of ["/.env", "/.env.local", "/package.json", "/.next/BUILD_ID", "/next.config.ts"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test("markup sent to the MCP route comes back as data, not as a page", async ({ request }) => {
  const script = "<script>alert(1)</script>";
  const response = await send(request, "/api/snippets/mcp", { jsonrpc: "2.0", id: script, method: script });
  expect(response.headers()["content-type"]).toContain("application/json");
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
});

test("markup and script links in Markdown are previewed as text and never run", async ({ page, baseURL }) => {
  const check = await watch(page, baseURL!);
  await open(page, "/markdown-editor");
  await page
    .getByLabel("Markdown", { exact: true })
    .fill('<img src=x onerror="window.pwned=1">\n<script>window.pwned=2</script>\n[go](javascript:window.pwned=3)\n[go2](jav&#x61;script:window.pwned=4)\n[fine](https://example.com/a"onmouseover="window.pwned=5)');
  const preview = page.getByRole("article", { name: "Preview" });
  await expect(preview).toContainText("<script>");
  await expect(preview.locator("img, script, [onerror], [onmouseover]")).toHaveCount(0);
  const hrefs = await preview.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
  for (const href of hrefs) expect(href).toMatch(/^https?:/);
  expect(await page.evaluate(() => (window as { pwned?: number }).pwned)).toBeUndefined();
  await check();
});

test("markup saved in the clipboard manager is shown as text after a reload", async ({ page, baseURL }) => {
  const check = await watch(page, baseURL!);
  const item = '<img src=x onerror="window.pwned=1">';
  await open(page, "/clipboard-manager");
  await page.getByRole("textbox", { name: "New item" }).fill(item);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await open(page, "/clipboard-manager");
  await expect(page.getByRole("listitem").filter({ hasText: item })).toBeVisible();
  expect(await page.evaluate(() => (window as { pwned?: number }).pwned)).toBeUndefined();
  await check();
});
