import { useState } from "react";
import { themes } from "@evenkit/tokens";
import { Button, LocaleProvider, ThemeBuilder, type LocaleMessages } from "@evenkit/ui";

const german: LocaleMessages = {
  themeBuilder: {
    title: "Markeneditor", name: "Markenname", identity: "Markendetails", palette: "Startpalette", paletteName: (_name, fallback) => `Palette ${fallback}`,
    mode: "Erscheinungsbild", light: "Hell", dark: "Dunkel", issues: "Prüfdetails", actions: "Aktionen und Fokus",
    contrast: (foreground, background, ratio, minimum) => `${foreground} auf ${background}: ${ratio}:1, mindestens ${minimum}:1.`,
    invalidSummary: (_count, formattedCount) => `${formattedCount} Probleme vor dem Export beheben.`,
    copyJson: "JSON kopieren", copying: "Wird kopiert…", copied: "In die Zwischenablage kopiert.",
    import: "Marke importieren", importInput: "Marken-JSON", importAction: "JSON importieren", importInvalid: "Gültiges Marken-JSON eingeben.",
    imported: "Marke importiert. Beide Darstellungen sind gültig.", downloadJson: "JSON herunterladen", downloaded: filename => `Download gestartet: ${filename}`,
  },
  themeBuilderColors: { accent: "Akzent", bg: "Seitenhintergrund" },
};
const initial = { ...themes.neutral, id: "localized-brand", name: "Host brand", description: "Host-owned brand description." };

export function LocalizedThemeBuilderPreview() {
  const [translated, setTranslated] = useState(true);
  const [localDirection, setLocalDirection] = useState(false);
  const [blankDiagnostic, setBlankDiagnostic] = useState(false);
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized theme builder example">
    <h3>Theme editing</h3>
    <p className="forms-preview-note">Change language while a draft is invalid or a copy is pending. The edited brand and its validation remain in place.</p>
    <div className="forms-preview-actions">
      <Button variant="outline" onClick={() => setTranslated(!translated)}>{translated ? "Use English theme labels" : "Use German theme labels"}</Button>
      <Button variant="outline" onClick={() => setLocalDirection(!localDirection)}>{localDirection ? "Use inherited theme direction" : "Use local LTR theme direction"}</Button>
      <Button variant="outline" onClick={() => setBlankDiagnostic(!blankDiagnostic)}>{blankDiagnostic ? "Use default theme diagnostics" : "Use blank theme diagnostic override"}</Button>
    </div>
    <LocaleProvider locale={translated ? "de-DE" : "en-US"} dir="rtl" messages={translated ? german : {}}>
      <ThemeBuilder defaultValue={initial} {...(localDirection ? { dir: "ltr" } : {})}
        labels={{ name: "Host brand name", copyCss: "Host CSS copy" }} colorLabels={{ accent: "Host accent" }}
        {...(blankDiagnostic ? { formatIssue: () => "" } : {})}
        writeText={async () => { await new Promise<void>(resolve => setTimeout(resolve, 800)); }} />
    </LocaleProvider>
  </section>;
}
