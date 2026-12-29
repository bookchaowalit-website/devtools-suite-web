import { createHash } from "node:crypto";
import { expect, open, test } from "./fixtures";
import type { Page } from "@playwright/test";

// One test per tool: a known input, and the output worked out here by hand (not read back from the app).
test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const seg = (page: Page, group: string, label: string) =>
  page.getByRole("group", { name: group }).getByRole("button", { name: label, exact: true });
const clip = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
// The route announcer of Next.js is also an (empty) alert.
const alert = (page: Page) => page.getByRole("alert").filter({ hasText: /\S/ });
const box = (page: Page, label: string | RegExp) =>
  page.getByRole(
    "textbox",
    typeof label === "string" ? { name: label, exact: true } : { name: label },
  );

test("Base64: Thai and emoji survive a round trip, URL-safe drops the padding, a bad value is explained", async ({
  page,
}) => {
  await open(page, "/base64");
  await expect(box(page, "Base64")).toHaveValue("SGVsbG8sIHBvcnRmb2xpbyE=");

  const text = "สวัสดี 🎨 café";
  await box(page, "Text").fill(text);
  await expect(box(page, "Base64")).toHaveValue(Buffer.from(text).toString("base64"));
  await page.getByRole("button", { name: "Copy", exact: true }).click();
  expect(await clip(page)).toBe(Buffer.from(text).toString("base64"));

  await page.getByRole("button", { name: "Swap: use the result as input" }).click();
  await expect(seg(page, "Direction", "Decode")).toHaveAttribute("aria-pressed", "true");
  await expect(box(page, "Text")).toHaveValue(text);

  await seg(page, "Direction", "Encode").click();
  await box(page, "Text").fill("???>>>");
  await expect(box(page, "Base64")).toHaveValue("Pz8/Pj4+");
  await page.getByRole("switch", { name: /URL-safe/ }).check();
  await expect(box(page, "Base64")).toHaveValue("Pz8_Pj4-");

  await seg(page, "Direction", "Decode").click();
  await box(page, "Base64").fill("***not base64***");
  await expect(alert(page)).toBeVisible();
  await expect(box(page, "Text")).toHaveValue("");
});

test("Color Palettes: the chosen palette is exported as CSS, Tailwind and JSON, and a color is copied", async ({
  page,
}) => {
  await open(page, "/color-palettes");
  await page.getByRole("radio", { name: /Ocean/ }).check({ force: true });
  await expect(page.getByRole("heading", { name: "Ocean" })).toBeVisible();
  const code = page.locator("pre code");
  await expect(code).toContainText("#023E8A");
  await expect(code).not.toContainText("#FF6B6B");
  await seg(page, "Format", "Tailwind").click();
  await expect(code).toContainText("#90E0EF");
  await seg(page, "Format", "JSON").click();
  await expect(code).toContainText('"#0077B6"');

  await page.getByRole("button", { name: "Copy #48CAE4" }).click();
  expect(await clip(page)).toBe("#48CAE4");
  await page.getByRole("button", { name: "Copy all HEX" }).click();
  expect(await clip(page)).toBe("#023E8A\n#0077B6\n#0096C7\n#48CAE4\n#90E0EF");
});

test("Color Picker: HEX and RGB edits agree, a wrong channel is flagged and keeps the last color", async ({
  page,
}) => {
  await open(page, "/colorpicker");
  const values = page.getByRole("group", { name: "Color values" });
  await page.getByLabel("HEX", { exact: true }).fill("#ff0000");
  await expect(values).toContainText("rgb(255, 0, 0)");
  await expect(values).toContainText("hsl(0, 100%, 50%)");
  await page.getByLabel("Green").fill("128");
  await expect(values).toContainText("#FF8000");
  await expect(values).toContainText("hsl(30, 100%, 50%)");

  await page.getByLabel("Blue").fill("300");
  await expect(page.getByText("must be a whole number from 0 to 255")).toBeVisible();
  await expect(values).toContainText("#FF8000");

  await page.getByRole("button", { name: "Copy RGB value" }).click();
  expect(await clip(page)).toBe("rgb(255, 128, 0)");
});

test("Cron Helper: reads an expression in words, lists five runs, rejects a bad field", async ({
  page,
}) => {
  await open(page, "/cron");
  await box(page, /Cron expression/).fill("*/15 * * * *");
  await expect(page.getByRole("heading", { name: "Meaning" }).locator("..")).toContainText(
    /15 minutes/i,
  );
  await expect(
    page
      .getByRole("list")
      .filter({ has: page.locator("time") })
      .locator("li"),
  ).toHaveCount(5);
  await seg(page, "Time zone", "UTC").click();
  await expect(page.getByRole("heading", { name: /Next 5 runs/ })).toContainText("UTC");
  const first = await page.locator("time").first().getAttribute("datetime");
  expect(new Date(first!).getUTCMinutes() % 15).toBe(0);

  await page
    .getByRole("group", { name: "Presets" })
    .getByRole("button", { name: "Hourly" })
    .click();
  await expect(box(page, /Cron expression/)).toHaveValue("0 * * * *");

  await box(page, /Cron expression/).fill("61 * * * *");
  await expect(alert(page)).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy", exact: true })).toBeDisabled();
  await expect(page.locator("time")).toHaveCount(0);
});

test("Date Calculator: days between, month-end rule, negative amounts and a bad amount", async ({
  page,
}) => {
  await open(page, "/date-calculator");
  await page.getByLabel("Start").fill("2024-01-31");
  await page.getByLabel("End").fill("2024-03-01");
  await expect(page.locator("dd").first()).toHaveText("30");

  await page.getByLabel("Date", { exact: true }).fill("2024-01-31");
  await page.getByLabel("Amount").fill("1");
  await seg(page, "Unit", "Months").click();
  await expect(page.getByText("Thu, Feb 29, 2024")).toBeVisible();
  await page.getByLabel("Amount").fill("-1");
  await seg(page, "Unit", "Weeks").click();
  await expect(page.getByText("Wed, Jan 24, 2024")).toBeVisible();

  await page.getByLabel("End").fill("2024-01-01");
  await expect(page.getByText("The end date is before the start date")).toBeVisible();
  await page.getByLabel("Amount").fill("1.5");
  await expect(page.getByText("Enter a whole number.")).toBeVisible();
});

test("Diff Checker: counts lines, swaps sides, copies a git patch, clear can be undone", async ({
  page,
}) => {
  await open(page, "/diffchecker");
  await expect(page.getByText("+2 added")).toBeVisible();
  await expect(page.getByText("−1 removed")).toBeVisible();
  await expect(page.getByText("2 unchanged")).toBeVisible();

  await page.getByLabel("File name in the patch").fill("src/app.txt");
  await page.getByRole("button", { name: "Copy diff" }).click();
  const patch = await clip(page);
  expect(patch).toContain("--- a/src/app.txt");
  expect(patch).toContain("+++ b/src/app.txt");
  expect(patch).toContain("-This is the first text.");
  expect(patch).toContain("+This is the second text.");

  await page.getByRole("button", { name: /Swap/ }).click();
  await expect(page.getByText("+1 added")).toBeVisible();
  await expect(page.getByText("−2 removed")).toBeVisible();

  await box(page, "Changed").fill("same\n");
  await box(page, "Original").fill("same\n");
  await expect(page.getByText("The two texts are identical.")).toBeVisible();

  await page.getByRole("button", { name: "Clear both" }).click();
  await expect(page.getByText("Paste text into both boxes to compare them.")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(box(page, "Original")).toHaveValue("same\n");
});

test("Engineering Calculator: beam results match the textbook formulas, bad input is explained", async ({
  page,
}) => {
  await open(page, "/engineering-calc");
  const result = page
    .getByRole("region", { name: "Result" })
    .or(page.locator("section[aria-labelledby=result-title]"));
  // Uniform load w = 4 kN/m over L = 4.2 m: M = wL²/8 = 8.82 kN·m, V = wL/2 = 8.40 kN.
  await expect(result).toContainText("8.82");
  await expect(result).toContainText("8.40");

  await page.getByLabel("Span (m)").fill("10");
  await page.getByLabel(/^Load \(/).fill("2");
  // M = 2·100/8 = 25.00, V = 2·10/2 = 10.00
  await expect(result).toContainText("25.00");
  await expect(result).toContainText("10.00");

  await page.getByRole("radio", { name: /Point/i }).first().check({ force: true });
  await expect(result).not.toContainText("25.00");

  await page.getByLabel("Span (m)").fill("0");
  await expect(alert(page)).toContainText("Span");
  await expect(result).toContainText("—");
});

test("Hash Generator: known SHA digests of text and of a file, formats, and a checksum check", async ({
  page,
}) => {
  await open(page, "/hashgen");
  const sha256 = "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9";
  const digest = page.locator("output.wb-digest");
  await expect(digest).toHaveText(sha256);

  await page.getByRole("radio", { name: /SHA-1/ }).check({ force: true });
  await expect(digest).toHaveText("2aae6c35c94fcfb415dbe95f408b9ce91ee846ed");
  await expect(page.getByText("SHA-1 is broken for security.")).toBeVisible();
  await page.getByRole("radio", { name: /SHA-256/ }).check({ force: true });
  await expect(digest).toHaveText(sha256);

  await box(page, /Expected hash/).fill(sha256.toUpperCase());
  await expect(page.getByText("Match: the SHA-256 hash is the same.")).toBeVisible();
  await box(page, /Expected hash/).fill("abcdef");
  await expect(page.getByText("No match.")).toBeVisible();

  await page.getByRole("button", { name: "Copy", exact: true }).click();
  expect(await clip(page)).toBe(sha256);

  await seg(page, "Hash a", "File").click();
  await page.locator('input[type="file"]').setInputFiles({
    name: "file.txt",
    mimeType: "text/plain",
    // Not the text in the box, so the digest can only come from the file.
    buffer: Buffer.from("from a file"),
  });
  const ofFile = createHash("sha256").update("from a file");
  await expect(digest).toHaveText(ofFile.copy().digest("hex"));
  await box(page, /Expected hash/).fill(ofFile.digest("base64"));
  await expect(page.getByText("Match: the SHA-256 hash is the same.")).toBeVisible();
});

test("JSON Converter: format, minify, JSON to YAML and back, a syntax error points at its line", async ({
  page,
}) => {
  await open(page, "/jsonconverter");
  const input = box(page, "JSON");
  await input.fill('{"name":"suite","tags":["a","b"],"count":1}');
  await expect(box(page, "Formatted JSON")).toHaveValue(
    '{\n  "name": "suite",\n  "tags": [\n    "a",\n    "b"\n  ],\n  "count": 1\n}',
  );
  await seg(page, "Indent", "4 spaces").click();
  await expect(box(page, "Formatted JSON")).toHaveValue(/\n {4}"name": "suite"/);

  await seg(page, "Conversion", "Minify").click();
  await expect(box(page, "Minified JSON")).toHaveValue(
    '{"name":"suite","tags":["a","b"],"count":1}',
  );

  await seg(page, "Conversion", "To YAML").click();
  await expect(box(page, "YAML")).toHaveValue("name: suite\ntags:\n    - a\n    - b\ncount: 1");
  await page.getByRole("button", { name: "Swap: use the result as input" }).click();
  await expect(seg(page, "Conversion", "To JSON")).toHaveAttribute("aria-pressed", "true");
  await expect(box(page, "YAML")).toHaveValue("name: suite\ntags:\n    - a\n    - b\ncount: 1");
  await expect(box(page, "JSON")).toHaveValue(/"tags": \[\s+"a",\s+"b"\s+\]/);

  await seg(page, "Conversion", "Format").click();
  await box(page, "JSON").fill('{\n  "a": 1,\n}');
  await expect(alert(page)).toBeVisible();
  await page.getByRole("button", { name: "Go to line 3" }).click();
  await expect(box(page, "JSON")).toBeFocused();
  expect(await box(page, "JSON").evaluate((area: HTMLTextAreaElement) => area.selectionStart)).toBe(
    12,
  );

  await page.getByRole("button", { name: "Clear" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(box(page, "JSON")).toHaveValue('{\n  "a": 1,\n}');
});

test("Markdown Editor: the preview follows the text, HTML is not run, reset can be undone", async ({
  page,
}) => {
  await open(page, "/markdown-editor");
  await box(page, "Markdown").fill(
    "# Title\n\n**bold** and *soft*\n\n- one\n- two\n\n[site](https://example.com)\n\n<script>window.__ran = 1</script>",
  );
  const preview = page.getByRole("article", { name: "Preview" });
  await expect(preview.getByRole("heading", { name: "Title" })).toBeVisible();
  await expect(preview.locator("strong")).toHaveText("bold");
  await expect(preview.getByRole("listitem")).toHaveCount(2);
  await expect(preview.getByRole("link", { name: "site" })).toHaveAttribute(
    "href",
    "https://example.com",
  );
  expect(
    await page.evaluate(() => (window as unknown as { __ran?: number }).__ran),
  ).toBeUndefined();
  await expect(page.getByText(/\d+ lines · \d+ words/)).toBeVisible();

  await page.getByRole("button", { name: "Reset to the sample text" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(box(page, "Markdown")).toHaveValue(/^# Title/);
  await box(page, "Markdown").fill("");
  await expect(page.getByText("The formatted text appears here.")).toBeVisible();
});

test("Code Minifier: JSON, CSS and JavaScript shrink, broken code is reported", async ({
  page,
}) => {
  await open(page, "/minifier");
  await box(page, "JSON").fill('{\n  "a": 1,\n  "b": [1, 2]\n}');
  await expect(box(page, "Minified")).toHaveValue('{"a":1,"b":[1,2]}');
  await expect(page.getByText(/\d+% smaller/)).toBeVisible();

  await seg(page, "Language", "CSS").click();
  await box(page, "CSS").fill("a {\n  color: red; /* note */\n}\n");
  await expect(box(page, "Minified")).toHaveValue("a{color: red;}");

  await seg(page, "Language", "JS").click();
  await box(page, "JavaScript").fill(
    "// say hi\nfunction hello(name) {\n  return 'hi ' + name;\n}\n",
  );
  await expect(box(page, "Minified")).toHaveValue(/^function hello\(name\)\{return"hi "\+name\}/);
  await box(page, "JavaScript").fill("function (");
  await expect(alert(page)).toBeVisible();

  await seg(page, "Language", "JSON").click();
  await box(page, "JSON").fill("{ nope");
  await expect(alert(page)).toBeVisible();
});

test("Number Base Converter: all four fields follow each other, big and negative numbers, prefix copy", async ({
  page,
}) => {
  await open(page, "/number-converter");
  await page.getByLabel(/^Decimal/).fill("255");
  await expect(page.getByLabel(/^Hexadecimal/)).toHaveValue(/^ff$/i);
  await expect(page.getByLabel(/^Binary/)).toHaveValue("1111 1111");
  await expect(page.getByLabel(/^Octal/)).toHaveValue("377");

  await page.getByLabel(/^Hexadecimal/).fill("0xDEADBEEF");
  await expect(page.getByLabel(/^Decimal/)).toHaveValue("3735928559");
  await page.getByLabel(/^Decimal/).fill("-10");
  await expect(page.getByLabel(/^Binary/)).toHaveValue("-1010");
  await page.getByLabel(/^Decimal/).fill("18446744073709551616");
  await expect(page.getByLabel(/^Hexadecimal/)).toHaveValue("1 0000 0000 0000 0000");

  await page.getByRole("switch", { name: /Copy with prefix/ }).check();
  await page.getByRole("button", { name: "Copy hexadecimal value" }).click();
  expect(await clip(page)).toBe("0x10000000000000000");

  await page.getByLabel(/^Binary/).fill("1012");
  await expect(alert(page)).toContainText("Binary");
  await expect(page.getByRole("button", { name: "Copy decimal value" })).toBeDisabled();
});

test("Regex Tester: matches, groups, flags, replace and an invalid pattern", async ({ page }) => {
  await open(page, "/regex");
  await box(page, "Pattern").fill(String.raw`(\d+)-(\d+)`);
  await page.getByLabel("Test text").fill("call 555-1234 or 800-9999 now");
  await expect(page.getByText("2 matches")).toBeVisible();
  const table = page.getByRole("table");
  await expect(table.getByRole("row", { name: /555-1234/ })).toContainText("5");
  await expect(table.getByRole("row").nth(1).getByRole("cell").nth(0)).toHaveText("555-1234");
  await expect(table.getByRole("row").nth(1).getByRole("cell").nth(1)).toHaveText("5");
  await expect(table.getByRole("row").nth(2).getByRole("cell").nth(2)).toHaveText("800");
  await expect(table.getByRole("row").nth(2).getByRole("cell").nth(3)).toHaveText("9999");

  await page.getByRole("group", { name: "Flags" }).getByRole("button", { name: /^g\b/ }).click();
  await expect(page.getByText("1 match", { exact: true })).toBeVisible();
  await page.getByRole("group", { name: "Flags" }).getByRole("button", { name: /^g\b/ }).click();

  await page.getByLabel("Replace with").fill("$2:$1");
  await expect(page.getByLabel("Text after replace")).toHaveText("call 1234:555 or 9999:800 now");
  await page.getByRole("button", { name: "Copy result" }).click();
  expect(await clip(page)).toBe("call 1234:555 or 9999:800 now");

  await box(page, "Pattern").fill("(unclosed");
  await expect(alert(page)).toBeVisible();
  await expect(page.getByText("Fix the pattern to see matches.")).toBeVisible();
});

test("URL Encoder: encode, decode, plus as space, whole URL, query table, a broken escape", async ({
  page,
}) => {
  await open(page, "/url-encoder");
  const text = "hello world?q=café & more";
  await expect(box(page, "Encoded")).toHaveValue(encodeURIComponent(text));
  await box(page, "Text").fill("a b&c=d/é");
  await expect(box(page, "Encoded")).toHaveValue("a%20b%26c%3Dd%2F%C3%A9");

  await seg(page, "What you are encoding", "Full URL").click();
  await box(page, "Text").fill("https://example.com/a b?x=1&y=é");
  await expect(box(page, "Encoded")).toHaveValue(encodeURI("https://example.com/a b?x=1&y=é"));

  await seg(page, "What you are encoding", "Query value").click();
  await seg(page, "Direction", "Decode").click();
  await box(page, "Encoded").fill("q%3Da+b%20c%C3%A9");
  await expect(box(page, "Text")).toHaveValue("q=a+b céc".replace("céc", "c" + "é"));
  await page.getByRole("switch", { name: /Treat \+ as space/ }).check();
  await expect(box(page, "Text")).toHaveValue("q=a b cé");

  await box(page, "Encoded").fill("%E0%A4%A");
  await expect(alert(page)).toBeVisible();

  await box(page, "Encoded").fill("https://x.test/?a=1&b=two%20words");
  await expect(page.getByRole("table")).toContainText("two words");
  await page.getByRole("button", { name: "Hide query parameters" }).click();
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("Latency Test: times this site and a stubbed address, keeps history, rejects a bad URL", async ({
  page,
}) => {
  await page.route("https://stub.test/**", (route) =>
    route.fulfill({ status: 200, body: "ok", headers: { "access-control-allow-origin": "*" } }),
  );
  await open(page, "/latency-test");
  await page.getByRole("button", { name: "Test", exact: true }).click();
  await expect(page.locator("ol.wb-log li")).toHaveCount(1);
  await expect(page.locator("dl.wb-figures div", { hasText: "Average" })).toContainText(/\d+ ms/);

  await box(page, /URL to test/).fill("https://stub.test/ping");
  await box(page, /URL to test/).press("Enter");
  await expect(page.locator("ol.wb-log li")).toHaveCount(2);
  await expect(page.getByText("response not readable").first()).toBeVisible();
  await page.getByRole("button", { name: /^Run \d+ times$/ }).click();
  await expect(page.locator("dl.wb-figures div", { hasText: "Median" })).toContainText(/\d+ ms/, {
    timeout: 30_000,
  });

  await box(page, /URL to test/).fill("ftp://example.com/file");
  await page.getByRole("button", { name: "Test", exact: true }).click();
  await expect(alert(page)).toHaveText(/Only http and https/);
  await box(page, /URL to test/).fill("");
  await page.getByRole("button", { name: "Test", exact: true }).click();
  await expect(alert(page)).toHaveText(/Enter a URL/);

  await page.getByRole("button", { name: "Clear history" }).click();
  await expect(page.getByText("No tests yet.")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.locator("ol.wb-log li").first()).toBeVisible();
});

test("Snippets: filter by language, search, read and copy a snippet, nothing found", async ({
  page,
}) => {
  await open(page, "/snippets");
  await expect(page.getByText("15 snippets", { exact: true })).toBeVisible();
  await seg(page, "Language", "Python").click();
  await expect(page.getByText("5 of 15 snippets")).toBeVisible();
  await page.getByRole("button", { name: /Chunk a list/ }).click();
  await expect(page.getByRole("heading", { name: /Chunk a list/ })).toBeVisible();
  await expect(page.locator("pre code")).toContainText("def chunks(items, size):");
  await page.getByRole("button", { name: "Copy", exact: true }).click();
  expect(await clip(page)).toContain("yield items[start:start + size]");

  await seg(page, "Language", "All").click();
  await page.getByLabel("Search snippets").fill("debounce");
  await expect(page.getByText("2 of 15 snippets")).toBeVisible();
  await page.getByLabel("Search snippets").fill("zzz-no-such");
  await expect(page.getByText("No snippet matches")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.getByText("15 snippets", { exact: true })).toBeVisible();
});

test("Snippets MCP endpoint: lists tools, searches, rejects broken requests", async ({
  request,
}) => {
  const call = (body: unknown) => request.post("/api/snippets/mcp", { data: body });
  const list = await (await call({ jsonrpc: "2.0", id: 1, method: "tools/list" })).json();
  expect(list.result.tools.map((tool: { name: string }) => tool.name).sort()).toEqual([
    "get_all",
    "get_by_id",
    "search",
  ]);
  const found = await (
    await call({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "search", arguments: { query: "groupBy" } },
    })
  ).json();
  expect(JSON.stringify(found.result)).toContain("groupBy");
  const bad = await request.post("/api/snippets/mcp", {
    data: Buffer.from("{nope"),
    headers: { "content-type": "application/json" },
  });
  expect(bad.status()).toBe(400);
  expect((await bad.json()).error.code).toBe(-32700);
  const unknown = await (await call({ jsonrpc: "2.0", id: 3, method: "nothing/here" })).json();
  expect(unknown.error).toBeTruthy();
});

// A host that cannot be reached makes the browser itself log an error, so this one test excuses that one address.
test.describe("unreachable address", () => {
  test.use({ outage: "https://down.test/" });
  test("Latency Test: an unreachable address is a readable failure, and the page keeps working", async ({
    page,
  }) => {
    await page.route("https://down.test/**", (route) => route.abort("connectionrefused"));
    await open(page, "/latency-test");
    await box(page, /URL to test/).fill("https://down.test/");
    await page.getByRole("button", { name: "Test", exact: true }).click();
    await expect(page.locator("ol.wb-log li")).toContainText("Failed");
    await expect(page.locator("dl.wb-figures div", { hasText: "Average" })).toContainText("—");
    await expect(page.getByRole("button", { name: "Test", exact: true })).toBeEnabled();
  });
});

test("Clipboard Manager: Save waits for the saved items, so it cannot write over them", async ({
  page,
}) => {
  // The saved items are read on a zero-delay timer: hold those timers, so the test can act before the read.
  await page.addInitScript(() => {
    const real = window.setTimeout.bind(window);
    const held: (() => void)[] = [];
    let holding = true;
    window.addEventListener("release-timers", () => {
      holding = false;
      held.splice(0).forEach((run) => real(run, 0));
    });
    window.setTimeout = ((run: () => void, delay?: number) =>
      holding && !delay ? held.push(run) : real(run, delay)) as typeof window.setTimeout;
  });
  await open(page, "/clipboard-manager");
  await box(page, /New item/).fill("typed early");
  await expect(page.getByText("Loading saved items")).toBeVisible();
  const save = page.getByRole("button", { name: "Save", exact: true });
  await expect(save).toBeDisabled();
  await page.evaluate(() => window.dispatchEvent(new Event("release-timers")));
  await expect(save).toBeEnabled();
});
