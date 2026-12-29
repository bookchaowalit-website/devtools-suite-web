import { expect, open, ready, test } from "./fixtures";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const KEY = "devtools-suite:clipboard-manager:items-v2";
const newItem = (page: import("@playwright/test").Page) =>
  page.getByRole("textbox", { name: "New item" });
const saved = (page: import("@playwright/test").Page, text: string) =>
  page.getByRole("listitem").filter({ hasText: text });

test("Clipboard Manager: save, find, pin, copy and reload keep the items", async ({ page }) => {
  await open(page, "/clipboard-manager");
  await expect(page.getByText("Nothing saved yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save", exact: true })).toBeDisabled();

  for (const text of ["ssh deploy@example.test", "SELECT * FROM users;", "สวัสดีครับ 🎨"]) {
    await newItem(page).fill(text);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(saved(page, text)).toBeVisible();
    await expect(newItem(page)).toHaveValue("");
  }
  await expect(page.getByRole("heading", { name: /Saved/ })).toContainText("3");

  await page.getByRole("searchbox", { name: "Search saved items" }).fill("select");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("searchbox", { name: "Search saved items" }).fill("nothing like this");
  await expect(page.getByText("No saved item matches")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(3);

  await saved(page, "ssh deploy").getByRole("button", { name: "Pin" }).click();
  await expect(page.getByRole("listitem").first()).toContainText("ssh deploy@example.test");
  await saved(page, "สวัสดี").getByRole("button", { name: "Copy" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("สวัสดีครับ 🎨");

  await page.reload();
  await ready(page);
  await expect(page.getByRole("listitem")).toHaveCount(3);
  await expect(page.getByRole("listitem").first()).toContainText("Pinned");
  await expect(page.getByRole("listitem").first()).toContainText("ssh deploy@example.test");
});

test("Clipboard Manager: delete can be undone, and a delete stays after reload", async ({
  page,
}) => {
  await open(page, "/clipboard-manager");
  for (const text of ["first note", "second note"]) {
    await newItem(page).fill(text);
    await page.getByRole("button", { name: "Save", exact: true }).click();
  }
  await saved(page, "first note").getByRole("button", { name: "Delete" }).click();
  await expect(saved(page, "first note")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(saved(page, "first note")).toBeVisible();

  await saved(page, "second note").getByRole("button", { name: "Delete" }).click();
  await page.reload();
  await ready(page);
  await expect(saved(page, "second note")).toHaveCount(0);
  await expect(saved(page, "first note")).toBeVisible();
});

test("Clipboard Manager: Paste reads the clipboard, and a blocked clipboard is explained", async ({
  page,
  context,
}) => {
  await open(page, "/clipboard-manager");
  await page.evaluate(() => navigator.clipboard.writeText("from the clipboard"));
  await page.getByRole("button", { name: "Paste", exact: true }).click();
  await expect(newItem(page)).toHaveValue("from the clipboard");

  await context.clearPermissions();
  await newItem(page).fill("");
  await page.getByRole("button", { name: "Paste", exact: true }).click();
  await expect(page.getByText("The browser blocked clipboard access.").first()).toBeAttached();
});

test("Clipboard Manager: damaged saved data is ignored and the tool keeps working", async ({
  page,
}) => {
  await page.addInitScript((key) => {
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem(key, "{this is not json");
    }
  }, KEY);
  await open(page, "/clipboard-manager");
  await expect(page.getByText("Nothing saved yet.")).toBeVisible();
  await newItem(page).fill("after the damage");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.reload();
  await ready(page);
  await expect(saved(page, "after the damage")).toBeVisible();

  // Items with the wrong shape are dropped one by one; good ones stay.
  await page.evaluate(
    (key) =>
      localStorage.setItem(
        key,
        JSON.stringify([
          { id: "x", text: "good", createdAt: 1, pinned: false },
          { id: 5, text: "bad" },
          "junk",
        ]),
      ),
    KEY,
  );
  await page.reload();
  await ready(page);
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(saved(page, "good")).toBeVisible();
});

test("Clipboard Manager: when the browser cannot store, the visitor is told the item will be lost", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await open(page, "/clipboard-manager");
  await newItem(page).fill("not stored");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(saved(page, "not stored")).toBeVisible();
  // What a screen reader hears says the same, never "Saved.".
  await expect(page.locator("p.wb-sr[role=status]").first()).toHaveText(/could not save this list/);
  await expect(
    page.getByRole("alert").filter({ hasText: /not saved|could not save/i }),
  ).toBeVisible();
});

test("deleting the last item when the list cannot be saved says so: it comes back", async ({
  page,
}) => {
  await open(page, "/clipboard-manager");
  await newItem(page).fill("keeps coming back");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(saved(page, "keeps coming back")).toBeVisible();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await saved(page, "keeps coming back").getByRole("button", { name: "Delete" }).click();
  await expect(saved(page, "keeps coming back")).toHaveCount(0);
  await expect(page.getByRole("alert").filter({ hasText: /could not save/i })).toContainText(
    "another tool",
  );
  await page.reload();
  await ready(page);
  await expect(saved(page, "keeps coming back")).toBeVisible();
});

test("the home page: search narrows the list, a quick JSON converter works, every tool opens", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await open(page, "/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Developer tools that run in your browser",
  );
  await expect(page.locator("#tool-search-count")).toHaveText("17 tools");

  await page.getByRole("searchbox", { name: "Search tools" }).fill("yaml");
  await expect(page.locator("#tool-search-count")).toHaveText("1 of 17 tools");
  await expect(page.locator("a.catalog-row")).toHaveText(/JSON Converter/);
  await page.getByRole("searchbox", { name: "Search tools" }).fill("hex to decimal");
  await expect(page.locator("a.catalog-row")).toHaveText(/Number Base Converter/);
  await page.getByRole("searchbox", { name: "Search tools" }).fill("zzzz");
  await expect(page.getByText("No tool matches")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.locator("#tool-search-count")).toHaveText("17 tools");

  await page.getByRole("textbox", { name: "JSON", exact: true }).fill('{"a":[1,2]}');
  await page
    .getByRole("group", { name: "Conversion" })
    .getByRole("button", { name: "Minify" })
    .click();
  await expect(page.getByRole("textbox", { name: "Minified JSON" })).toHaveValue('{"a":[1,2]}');

  const links = await page
    .locator("a.catalog-row")
    .evaluateAll((rows) =>
      rows.map((row) => [row.getAttribute("href"), row.querySelector("h3")?.textContent]),
    );
  expect(links).toHaveLength(17);
  for (const [href, name] of links) {
    await page.goto(href!);
    await ready(page);
    await expect(
      page.getByRole("heading", { level: 1 }),
      `${href} is the ${name} page`,
    ).toContainText(name!.replace(/ Test$/, ""));
  }
});

test("security headers, a real 404 page, and the old subdomains forward to their tool", async ({
  request,
}) => {
  const home = await request.get("/");
  expect(home.headers()).toMatchObject({
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
  });
  expect(home.headers()["content-security-policy"]).toContain("frame-ancestors 'self'");
  const missing = await request.get("/no-such-tool");
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("Page not found");

  const old = await request.get("/", {
    headers: { host: "regex.bookchaowalit.com" },
    maxRedirects: 0,
  });
  expect(old.status()).toBe(308);
  expect(old.headers().location).toBe("https://devtools.bookchaowalit.com/regex");
});
