import { useCallback, useState } from "react";
import { Button, HelpCenter, LocaleProvider, ProductOnboarding, SearchResults, SupportContact, useSearchResults, type LocaleMessages, type SearchLoader } from "@evenkit/ui";

const messages: LocaleMessages = {
  searchResults: { search: "Hilfe suchen", results: "Suchergebnisse", retry: "Suche wiederholen", count: total => `${total} Ergebnisse` },
  searchRequest: { invalidPage: "Die Suchantwort ist ungültig.", failed: "Die Suche ist fehlgeschlagen." },
  supportContact: { send: "Anfrage senden", cancel: "Senden abbrechen", failed: "Die Anfrage konnte nicht gesendet werden.", cancelled: "Abgebrochen. Ihre Nachricht bleibt erhalten." },
  productOnboarding: { startTour: "Einführung starten", resumeTour: "Einführung fortsetzen", failed: "Der Schritt konnte nicht abgeschlossen werden.", progress: (done, total) => `${done} von ${total} Schritten abgeschlossen` },
  guidedTour: { progress: (step, total) => `Schritt ${step} von ${total}`, dismiss: "Einführung schließen", finish: "Fertig" },
  helpCenter: { wrongArticle: "Der Dienst hat einen anderen Artikel geliefert.", contact: "Support kontaktieren", closeContact: "Support schließen" },
};
const article = { id: "guide", title: "Project guide", group: "Projects", excerpt: "Host article summary." };

function HelpJourney() {
  const [requests, setRequests] = useState(0);
  const [allowSuccess, setAllowSuccess] = useState(false);
  const load = useCallback<SearchLoader>(async query => {
    setRequests(value => value + 1);
    await new Promise(resolve => setTimeout(resolve, 200));
    if (query.query === "empty-error") throw new Error("  ");
    return { items: [{ ...article, id: `guide-${query.page}` }], total: query.query === "invalid" ? -1 : 2 };
  }, []);
  const search = useSearchResults({ contextKey: "localized-help-search", load, debounceMs: 0, pageSize: 1 });
  return <>
    <Button variant="outline" aria-pressed={allowSuccess} onClick={() => setAllowSuccess(value => !value)}>Allow help success</Button>
    <div data-testid="localized-help-search"><output aria-label="Search requests">{requests}</output><SearchResults query={search.query} items={search.data?.items ?? []} total={search.data?.total ?? 0}
      page={search.page} pageSize={search.pageSize} loading={search.loading} error={search.error} onQueryChange={search.setQuery} onPageChange={search.setPage} onRetry={search.retry} onSelect={() => undefined} /></div>
    <SupportContact data-testid="localized-support" onSend={async () => { await new Promise(resolve => setTimeout(resolve, 600)); if (allowSuccess) return { reference: "HOST-2048" }; throw new Error(""); }} />
    <ProductOnboarding contextKey="localized-onboarding" labels={{ title: "Setup example" }} items={[{ id: "invite", title: "Invite a colleague", actionLabel: "Try setup action" }]}
      onAction={async () => { throw undefined; }} tourSteps={[{ id: "intro", title: "Your workspace", description: "Host tour description." }]} />
    <div data-testid="localized-help-articles"><HelpCenter contextKey="localized-articles" categories={[{ id: "projects", label: "Projects", articles: [article] }]}
      onSearch={async () => ({ items: [article], total: 1 })} onLoadArticle={async () => { await new Promise(resolve => setTimeout(resolve, 600)); return { id: allowSuccess ? article.id : "wrong", title: article.title, content: "Host article content." }; }} onContact={async () => ({ reference: "host-receipt" })} /></div>
  </>;
}

export function LocalizedHelpPreview() {
  const [translated, setTranslated] = useState(false);
  return <section className="forms-preview-stack" aria-label="Localized help example">
    <Button variant="outline" aria-pressed={translated} onClick={() => setTranslated(value => !value)}>Translate help controls</Button>
    <LocaleProvider locale={translated ? "de-DE" : "en-US"} dir={translated ? "rtl" : "ltr"} messages={translated ? messages : {}}><HelpJourney /></LocaleProvider>
  </section>;
}
