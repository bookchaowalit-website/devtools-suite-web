import { test as base, expect, type Page } from "@playwright/test";

/**
 * Collects what a visitor would feel as broken; `check` fails the test on any of it.
 * With `failing`, a test makes requests under one address fail on purpose: only their load errors are excused.
 */
export async function watch(page: Page, baseURL: string, failing: () => string = () => "") {
  const problems: string[] = [];
  // Statistics scripts exist only on Vercel.
  await page.route(/\/_vercel\//, (route) =>
    route.fulfill({ status: 200, contentType: "text/javascript", body: "" }),
  );
  page.on("pageerror", (error) => problems.push(`uncaught: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    if (
      failing() &&
      message.location().url.startsWith(failing()) &&
      message.text().startsWith("Failed to load resource")
    )
      return;
    problems.push(`console: ${message.text()}`);
  });
  // A request that never got an answer. ERR_ABORTED is the browser dropping one itself, e.g. on leaving the page.
  page.on("requestfailed", (request) => {
    const why = request.failure()?.errorText ?? "";
    if (request.url().startsWith(baseURL) && !why.includes("ERR_ABORTED"))
      problems.push(`${why} ${request.url()}`);
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && response.url().startsWith(baseURL))
      problems.push(`${response.status()} ${response.url()}`);
  });
  return async function check() {
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(over, "the page scrolls sideways").toBeLessThanOrEqual(1);
    expect(problems).toEqual([]);
  };
}

/** Opens a page and waits until React has taken over its controls: input before that is lost. */
export async function open(page: Page, path = "/") {
  await page.goto(path);
  await ready(page);
}
export async function ready(page: Page) {
  await page.waitForFunction(() => {
    const controls = [...document.querySelectorAll("button, input, select, textarea")];
    return controls.every((control) =>
      Object.keys(control).some((key) => key.startsWith("__reactProps")),
    );
  });
}

// Every test also fails on an uncaught error, a console error, a failed request to this app, or sideways scrolling.
// `test.use({ outage: url })` is for tests that make requests to that address fail on purpose.
export const test = base.extend<{ outage: string; clean: void }>({
  outage: ["", { option: true }],
  clean: [
    async ({ page, baseURL, outage }, use) => {
      const check = await watch(page, baseURL!, () => outage);
      await use();
      await check();
    },
    { auto: true },
  ],
});
export { expect };
