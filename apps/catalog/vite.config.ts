import { defineConfig } from "vite";
import { Features } from "lightningcss";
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
  // The catalog can mirror a preview without translating it. Replacing :dir()
  // with language selectors breaks punctuation and directional controls.
  css: { lightningcss: { exclude: Features.DirSelector } },
  server: { strictPort: true },
  preview: { strictPort: true },
  build: { sourcemap: true, manifest: true }
});
