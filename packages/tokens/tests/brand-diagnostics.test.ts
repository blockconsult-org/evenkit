import { describe, expect, it } from "vitest";
import { brandSchema, colorModes, themes } from "../src/index.js";

describe("brand contrast diagnostics", () => {
  it("retains semantic pair details for both appearances without changing validation messages", () => {
    for (const mode of colorModes) {
      const brand = { ...themes.neutral, modes: { ...themes.neutral.modes, [mode]: { ...themes.neutral.modes[mode], accent: themes.neutral.modes[mode].bg } } };
      const result = brandSchema.safeParse(brand);
      expect(result.success).toBe(false);
      if (result.success) throw new Error("An unreadable accent must be rejected.");
      const issue = result.error.issues.find(issue => issue.code === "custom"
        && issue.params?.foreground === "accent" && issue.params?.background === "bg");
      expect(issue).toMatchObject({
        code: "custom", path: ["modes", mode, "accent"],
        message: "accent against bg is 1.00:1; requires 4.5:1.",
        params: { kind: "contrast", mode, foreground: "accent", background: "bg", ratio: 1, minimum: 4.5 },
      });
    }
    expect(brandSchema.parse(themes.neutral)).toEqual(themes.neutral);
  });
});
