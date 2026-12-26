import { useEffect, useState } from "react";
import { shapeNames, themeNames, type ColorMode, type Shape, type ThemeName } from "@evenkit/tokens";
import { savePreference } from "./site-storage";

const appearances = ["system", "light", "dark"] as const;
type Appearance = (typeof appearances)[number];

export function readPreference<T extends string>(key: string, options: readonly T[], fallback: T): T {
  try {
    // Preserve preferences saved before the Evenkit rename on this origin.
    const stored = localStorage.getItem(`evenkit.catalog.${key}`) ?? localStorage.getItem(`project-kit.catalog.${key}`);
    return options.find((option) => option === stored) ?? fallback;
  } catch {
    return fallback;
  }
}

export interface CatalogPreferences {
  theme: ThemeName;
  mode: ColorMode;
  shape: Shape;
  onThemeChange: (theme: ThemeName) => void;
  onShapeChange: (shape: Shape) => void;
  onToggleAppearance: () => void;
  onResetPreferences: () => void;
}

export function useCatalogPreferences(): CatalogPreferences {
  const [theme, setTheme] = useState<ThemeName>(() => readPreference("theme", themeNames, "neutral"));
  const [shape, setShape] = useState<Shape>(() => readPreference("shape", shapeNames, "rounded"));
  const [appearance, setAppearance] = useState<Appearance>(() => readPreference("appearance", appearances, "system"));
  const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  const mode: ColorMode = appearance === "system" ? (systemDark ? "dark" : "light") : appearance;

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const change = () => setSystemDark(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.kitTheme = theme;
    if (appearance === "system") delete document.documentElement.dataset.kitMode;
    else document.documentElement.dataset.kitMode = appearance;
    document.documentElement.dataset.kitShape = shape;
  }, [theme, appearance, shape]);

  // Browsing, including following the system appearance, should not write defaults.
  return {
    theme, mode, shape,
    onThemeChange(value) { setTheme(value); savePreference("theme", value); },
    onShapeChange(value) { setShape(value); savePreference("shape", value); },
    onToggleAppearance() {
      const next = mode === "light" ? "dark" : "light";
      setAppearance(next);
      savePreference("appearance", next);
    },
    onResetPreferences() {
      setTheme("neutral");
      setShape("rounded");
      setAppearance("system");
    },
  };
}
