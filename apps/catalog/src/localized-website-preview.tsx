import { useState } from "react";
import { Button, ImageGallery, LocaleProvider, PricingComparison, ResourceIndex, type LocaleMessages, type WebsiteResource } from "@evenkit/ui";

const messages: LocaleMessages = {
  pricingComparison: { billingInterval: "Zahlungsintervall", monthly: "Monatlich", yearly: "Jährlich", included: "Enthalten", choose: name => `${name} wählen`, selected: interval => interval === "monthly" ? "Monatlich ausgewählt" : "Jährlich ausgewählt", saved: name => `${name}: Auswahl gespeichert.`, error: "Auswahl fehlgeschlagen. Erneut versuchen." },
  resourceIndex: { search: "Ressourcen suchen", category: "Kategorie", allCategories: "Alle Kategorien", clear: "Filter löschen", empty: "Keine passenden Ressourcen.", count: (count, category) => category ? `${count} Ergebnisse in ${category}` : `${count} Ergebnisse`, page: (page, total) => `Seite ${page} von ${total}`, nextLabel: "Nächste Seite", readLabel: title => `${title} lesen` },
  imageGallery: { view: alt => `${alt} ansehen`, previousLabel: "Vorheriges Bild", nextLabel: "Nächstes Bild", count: (current, total) => `${current} von ${total}` },
};
const resources: WebsiteResource[] = [
  { id: "one", title: "Host guide", description: "The application owns this article summary.", category: "Guides", kind: "resource" },
  { id: "two", title: "Host story", description: "The application owns this case study.", category: "Stories", kind: "case-study" },
  { id: "three", title: "Other guide", description: "A second guide supplied by the application.", category: "Guides", kind: "resource" },
];
const images = ["First", "Second", "Third"].map((name, index) => ({ id: name, alt: `${name} sample`, caption: `Host caption ${index + 1}`, src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="${["#d9e5df", "#e8ddcc", "#dce2ed"][index]}"/><circle cx="200" cy="150" r="80" fill="#36483f"/></svg>`)}` }));

export function LocalizedWebsitePreview() {
  const [translated, setTranslated] = useState(true);
  const [failNext, setFailNext] = useState(true);
  const [galleryLtr, setGalleryLtr] = useState(false);
  const [opened, setOpened] = useState("");
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized website examples">
    <h3>Website content and navigation</h3>
    <div className="forms-preview-actions"><Button variant="outline" onClick={() => setTranslated(!translated)}>{translated ? "Use English website" : "Use German website"}</Button><Button variant="outline" onClick={() => setGalleryLtr(!galleryLtr)}>{galleryLtr ? "Use RTL gallery" : "Use LTR gallery"}</Button></div>
    <LocaleProvider locale={translated ? "de-DE" : "en-US"} dir="rtl" messages={translated ? messages : {}}>
      <PricingComparison title="Localized plans" plans={[{ id: "team", name: "Team", description: "A host-owned plan description.", monthly: "€24 / month", yearly: "€240 / year", features: { reviews: true } }]} features={[{ id: "reviews", label: "Shared reviews" }]} onChoose={async () => { if (failNext) { setFailNext(false); await Promise.reject(undefined); } }} />
      <ResourceIndex title="Localized resources" resources={resources} pageSize={1} onOpen={resource => setOpened(resource.title)} labels={{ read: () => "Read host article" }} />
      <p role="status" aria-label="Opened website article">{opened}</p>
      <ImageGallery title="Localized gallery" images={images} {...(galleryLtr ? { dir: "ltr" as const } : {})} />
    </LocaleProvider>
  </section>;
}
