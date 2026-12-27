import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    // The browser run is one test file: running files one at a time keeps it from slowing the timing tests.
    fileParallelism: false,
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}"],
    coverage: { provider: "v8", include: ["app/**/*.{ts,tsx}", "lib/**/*.ts"], exclude: ["app/more-projects/**"] },
  },
});
