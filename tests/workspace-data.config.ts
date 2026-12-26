import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["apps/admin-starter/lib/workspace-data/storage.test.ts"] } });
