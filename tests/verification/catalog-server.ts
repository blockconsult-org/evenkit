import { resolve } from "node:path";

export function catalogServer(portVariable: string, fallbackPort: number) {
  const port = Number(process.env[portVariable] ?? fallbackPort);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error(`${portVariable} must be an integer from 1024 to 65535.`);
  const url = `http://127.0.0.1:${port}`;
  return {
    url,
    webServer: {
      command: "node scripts/verification/serve-catalog.mjs",
      url,
      reuseExistingServer: false,
      timeout: 30_000,
      env: { EVENKIT_VERIFICATION_PORT: String(port), EVENKIT_CATALOG_FIXTURE: resolve(process.env.EVENKIT_CATALOG_FIXTURE ?? "apps/catalog/dist") },
    },
  };
}
