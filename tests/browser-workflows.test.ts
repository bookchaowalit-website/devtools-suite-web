import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";

// CI measures coverage by calling vitest directly, so the browser tests are started from here.
// One browser worker, so the timing checks in the unit tests next to it are not starved of CPU.
it("the browser workflows pass", { timeout: 600_000 }, () => {
  const env = { ...process.env, NODE_ENV: "production", VITEST: undefined } as NodeJS.ProcessEnv;
  const run = spawnSync(process.execPath, ["e2e/run.mjs", "--workers=1"], {
    stdio: "inherit",
    env,
  });
  expect(run.status).toBe(0);
});
