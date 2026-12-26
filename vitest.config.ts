import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { include: ["packages/**/*.test.ts", "tests/llms.test.ts", "tests/registry-localization.test.ts", "tests/registry-*-localization.test.ts", "apps/admin-starter/lib/workspace-data/storage.test.ts"], passWithNoTests: false }
});
