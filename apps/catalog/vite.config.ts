import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { llmsFiles } from "./llms/llms-plugin.js";

const uiManifest: unknown = JSON.parse(readFileSync(new URL("../../packages/ui/package.json", import.meta.url), "utf8"));
if (!uiManifest || typeof uiManifest !== "object" || !("version" in uiManifest) || typeof uiManifest.version !== "string") {
  throw new Error("The UI package must declare its version before building the catalog.");
}

export default defineConfig({
  define: { __EVENKIT_VERSION__: JSON.stringify(uiManifest.version) },
  plugins: [react(), llmsFiles()],
  server: { strictPort: true },
  preview: { strictPort: true },
  build: { sourcemap: true, manifest: true }
});
