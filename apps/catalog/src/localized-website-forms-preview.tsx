import { useState } from "react";
import { Button, LocaleProvider, type LocaleMessages } from "@evenkit/ui";
import { ContactForm } from "../../../registry/blocks/website/contact-form";
import { NewsletterForm } from "../../../registry/blocks/website/newsletter-form";
import { ArticleLayout } from "../../../registry/blocks/website/article-layout";

const messages: LocaleMessages = {
  websiteContactForm: { name: "Name", email: "E-Mail", organization: "Organisation", message: "Nachricht", missingName: "Name fehlt.", invalidEmail: "E-Mail prüfen.", missingMessage: "Nachricht fehlt.", errorSummary: "Eingaben prüfen", submit: "Anfrage senden", pending: "Anfrage wird gesendet…", failureHeading: "Anfrage fehlgeschlagen", failure: "Eingaben bleiben erhalten.", retry: "Erneut senden", sentHeading: "Anfrage gesendet", sent: "Ihre Anfrage ist angekommen.", startAgain: "Neue Anfrage" },
  websiteNewsletterForm: { email: "Newsletter-E-Mail", invalidEmail: "Newsletter-E-Mail prüfen.", invalidConsent: "Zustimmung erforderlich.", submit: "Anmelden", pending: "Anmeldung läuft…", sentHeading: "Anmeldung erhalten", startAgain: "Andere E-Mail" },
  websiteArticle: { contents: "Auf dieser Seite" },
};

/** Delayed host responses exercise translation changes without resetting drafts. */
export function LocalizedWebsiteFormsPreview() {
  const [translated, setTranslated] = useState(true);
  const [blankDiagnostics, setBlankDiagnostics] = useState(false);
  const [failNext, setFailNext] = useState(true);
  const [accepted, setAccepted] = useState("");
  const dictionary: LocaleMessages = blankDiagnostics ? {
    ...messages,
    websiteContactForm: { ...messages.websiteContactForm, missingName: " ", invalidEmail: "\t", missingMessage: "\n" },
    websiteNewsletterForm: { ...messages.websiteNewsletterForm, invalidEmail: " ", invalidConsent: " " },
  } : messages;
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized website forms">
    <h3>Website forms and article navigation</h3>
    <div className="forms-preview-actions"><Button onClick={() => setTranslated(!translated)}>{translated ? "Use English forms" : "Use German forms"}</Button><Button onClick={() => setBlankDiagnostics(!blankDiagnostics)}>{blankDiagnostics ? "Restore form diagnostics" : "Use blank form diagnostics"}</Button></div>
    <LocaleProvider locale={translated ? "de-DE" : "en-US"} dir="rtl" messages={translated ? dictionary : {}}>
      <ContactForm heading="Host inquiry" consent={{ label: "Host inquiry consent", required: true, errorMessage: "Host consent is required." }} onSubmit={async (values, { signal }) => {
        await new Promise(resolve => setTimeout(resolve, 500));
        if (signal.aborted) return;
        if (failNext) { setFailNext(false); throw new Error("Private transport detail must stay hidden"); }
        setAccepted(values.email);
      }} />
      <NewsletterForm heading="Host newsletter" dir="ltr" consent={{ label: "Host newsletter consent", required: true, errorMessage: " " }} messages={{ failure: "Host safe newsletter failure." }} onSubmit={async (values, { signal }) => {
        await new Promise(resolve => setTimeout(resolve, 500));
        if (!signal.aborted) setAccepted(values.email);
      }} />
      <ArticleLayout headingAs="h3" title="Host article" sections={[{ id: "host-section", title: "Host section", content: "This article text belongs to the application." }]} />
    </LocaleProvider>
    <p role="status" aria-label="Accepted website form">{accepted}</p>
  </section>;
}
