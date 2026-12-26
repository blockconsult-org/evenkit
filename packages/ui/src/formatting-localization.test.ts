/// <reference types="node" />
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ModuleKind, ScriptTarget, transpileModule } from "typescript";
import { describe, expect, it } from "vitest";
import { FormattedDate, FormattedTimestamp, formatDateOnly, formatNumber } from "./formatting.js";
import { formatTimestamp } from "./formatting-utils.js";
import { LocaleProvider } from "./localization.js";

describe("formatting boundaries", () => {
  it("runs pure helpers under react-server conditions without React or client modules", async () => {
    const directory = await mkdtemp(join(tmpdir(), "evenkit-pure-formatters-"));
    try {
      await writeFile(join(directory, "package.json"), '{"type":"module"}');
      for (const name of ["date-utils", "formatting-utils"]) {
        const source = await readFile(new URL(`./${name}.ts`, import.meta.url), "utf8");
        const emitted = transpileModule(source, { compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 } }).outputText;
        await writeFile(join(directory, `${name}.js`), emitted);
      }
      const output = execFileSync(process.execPath, ["--conditions=react-server", "--input-type=module", "-e", "import { formatNumber, formatDateOnly } from './formatting-utils.js'; process.stdout.write(formatNumber(1234.5, { locale: 'de-DE' }) + '|' + formatDateOnly('2026-10-25', { locale: 'en-US', dateStyle: 'long' }));"], { cwd: directory, encoding: "utf8", timeout: 10_000 });
      expect(output).toBe("1.234,5|October 25, 2026");
    } finally { await rm(directory, { recursive: true, force: true }); }
  });

  it("inherits display locale without changing canonical datetime or explicit timezone", () => {
    const html = renderToStaticMarkup(createElement(LocaleProvider, { locale: "de-DE", dir: "rtl" },
      createElement(FormattedDate, { value: "2026-10-25", options: { dateStyle: "long" } }),
      createElement(FormattedDate, { value: "2026-10-25", dir: "ltr", options: { locale: "en-US", dateStyle: "long" } }),
      createElement(FormattedTimestamp, { value: "2026-10-25T00:30:00Z", options: { timeZone: "Europe/Vienna", timeStyle: "short" } })));
    expect(html).toContain('dir="rtl" dateTime="2026-10-25">25. Oktober 2026</time>');
    expect(html).toContain('dir="ltr" dateTime="2026-10-25">October 25, 2026</time>');
    expect(html).toContain('dateTime="2026-10-25T00:30:00Z">02:30</time>');
  });

  it("retains pure helper exports and explicit-locale behavior outside React", () => {
    expect(formatNumber(1234.5)).toBe("1,234.5");
    expect(formatNumber(1234.5, { locale: "de-DE" })).toBe("1.234,5");
    expect(formatDateOnly("2026-10-25", { locale: "en-US", dateStyle: "long" })).toBe("October 25, 2026");
    expect(() => formatTimestamp("2026-10-25T00:30:00Z", { timeZone: "" })).toThrow("display timezone");
    expect(() => formatTimestamp("2026-10-25T00:30:00", { timeZone: "UTC" })).toThrow("explicit UTC offset");
    const standalone = renderToStaticMarkup(createElement(FormattedDate, { value: "2026-10-25", options: { dateStyle: "long" } }));
    expect(standalone).toContain(">October 25, 2026</time>");
  });
});
