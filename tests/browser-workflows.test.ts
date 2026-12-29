import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";

// CI measures coverage by calling vitest directly, so the browser tests are started from here.
// One browser worker and one test file at a time (vitest.config.mts), so the timing checks in the unit tests next to it are not starved of CPU.
it("the browser workflows pass", { timeout: 600_000 }, () => {
  const env = { ...process.env, NODE_ENV: "production", VITEST: undefined } as NodeJS.ProcessEnv;
  const run = spawnSync(process.execPath, ["e2e/run.mjs", "--workers=1"], {
    stdio: "inherit",
    timeout: 540_000,
    env,
  });
  expect(run.status).toBe(0);
});
