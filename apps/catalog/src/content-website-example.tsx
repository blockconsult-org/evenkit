"use client";

import { useId, useRef, useState } from "react";
import "@evenkit/tokens/css";
import "@evenkit/ui/css";
import { Button, Checkbox, Dialog, DialogContent, DialogDescription, DialogTitle, ImageGallery, LogoStrip, PricingComparison, ResourceIndex, TeamSection, Testimonials, type WebsiteResource } from "@evenkit/ui";

// Fictional content and prices. Replace with your approved copy, assets and routes.
const plans = [
  { id: "solo", name: "Solo", description: "A private notebook for your projects.", monthly: "€9 / month", yearly: "€90 / year", features: { projects: "5", guests: "2", history: "30 days" } },
  { id: "team", name: "Team", description: "Project notes and reviews for a working team.", monthly: "€24 / month", yearly: "€240 / year", features: { projects: "50", guests: "20", history: "1 year" }, recommended: true },
];
const features = [{ id: "projects", label: "Projects" }, { id: "guests", label: "Guests" }, { id: "history", label: "History" }];
const resources: (WebsiteResource & { body: string })[] = [
  { id: "reviews", title: "Run a weekly review", description: "A checklist for closing out the week and assigning follow-up work.", body: "Open last week’s list and check off finished tasks. For each unfinished item, decide whether to drop it, defer it or give it a new owner. Finish by reading out next week’s commitments.", category: "Guides", kind: "resource" },
  { id: "handoffs", title: "Write a useful handoff", description: "Record decisions, open questions, and the next owner in one document.", body: "Start with the next decision and who will make it. Link the latest working file, flag any feedback that still needs an answer and suggest a date for the first check-in.", category: "Guides", kind: "resource" },
  { id: "atelier", title: "Atelier project journal", description: "A fictional example of a studio keeping feedback beside its project files.", body: "Atelier used to track print revisions in email. For the spring catalogue, the studio put each proof in the journal with two notes from the printer. The designer could see which colour changes belonged to each proof.", category: "Stories", kind: "case-study" },
  { id: "decisions", title: "Keep a decision log", description: "A short template for recording the context behind a choice.", body: "Give the entry a date and a title. In the first paragraph, explain the constraint. In the second, record the options and why the team chose one. Finish with the condition that would prompt a review.", category: "Templates", kind: "resource" },
];
function sampleImage(label: string, light: boolean) {
  // Original editorial artwork; these colors belong to the artwork, not UI controls.
  const art = label === "Workshop"
    ? '<path d="M0 80H640M0 160H640M0 240H640M0 320H640M80 0V400M160 0V400M240 0V400M320 0V400M400 0V400M480 0V400M560 0V400" stroke="#c9c6b8"/><circle cx="245" cy="195" r="130" fill="#879f91"/><path d="M245 65A130 130 0 0 1 375 195H245Z" fill="#263e33"/><rect x="375" y="65" width="130" height="130" fill="#d0b781"/><circle cx="440" cy="260" r="65" fill="#e5d8ba"/>'
    : label === "Journal"
      ? '<g transform="translate(170 40) rotate(9 150 175)"><rect x="10" y="14" width="300" height="350" fill="#192b23"/><rect width="300" height="350" fill="#eee9df"/><rect x="20" width="4" height="350" fill="#a8b8ac"/><text x="48" y="72" fill="#263e33" font-size="16" letter-spacing="3">FIELD NOTES</text><path d="M48 100H254M48 284H254M48 304H190" stroke="#acb5aa"/><circle cx="152" cy="190" r="63" fill="#a8b8ac"/><path d="M89 190A63 63 0 0 1 215 190Z" fill="#263e33"/><text x="48" y="332" fill="#263e33" font-size="13">VOLUME 01 / PROJECT JOURNAL</text></g>'
      : '<path d="M80 330H560" stroke="#263e33" stroke-width="6"/><rect x="100" y="110" width="90" height="217" fill="#a8b8ac"/><rect x="200" y="75" width="100" height="252" fill="#263e33"/><rect x="310" y="135" width="75" height="192" fill="#d0b781"/><g transform="rotate(-12 430 327)"><rect x="406" y="95" width="90" height="232" fill="#879f91"/><path d="M424 120H477M424 285H477" stroke="#eee9df" stroke-width="3"/></g><path d="M118 135H172M218 103H282M328 158H367" stroke="#eee9df" stroke-width="3"/>';
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" fill="${light ? "#eee9df" : "#313b37"}"/>${art}<text x="40" y="438" font-size="25" font-family="sans-serif" fill="${light ? "#17251c" : "#eee9df"}">${label}</text><text x="600" y="438" text-anchor="end" font-size="12" letter-spacing="2" font-family="sans-serif" fill="${light ? "#17251c" : "#eee9df"}">FIELDWORK / STUDIES</text></svg>`)}`;
}
const gallery = [
  { id: "workshop", src: sampleImage("Workshop", true), alt: "Workshop concept board", caption: "A sample concept board for a shared workshop." },
  { id: "journal", src: sampleImage("Journal", false), alt: "Project journal concept", caption: "A sample layout for a project journal." },
  { id: "library", src: sampleImage("Library", true), alt: "Resource library concept", caption: "A sample layout for a resource library." },
];

/** A complete, local example. Pass an onChoosePlan adapter to persist a selection. */
export function ContentWebsiteExample({ variant = "product", onChoosePlan }: { variant?: "product" | "studio"; onChoosePlan?: (id: string, interval: "monthly" | "yearly", context: { signal: AbortSignal }) => Promise<void> }) {
  const [article, setArticle] = useState<WebsiteResource | null>(null);
  const [failNext, setFailNext] = useState(false);
  const failure = useRef(false);
  const articleTrigger = useRef<HTMLElement | null>(null);
  const id = useId();
  const studio = variant === "studio";
  const name = studio ? "Fieldwork Studio" : "Fieldwork Notes";
  function navigate(section: string) {
    const target = document.getElementById(`${id}-${section}`);
    target?.scrollIntoView({ block: "start" }); target?.focus({ preventScroll: true });
  }
  async function choose(plan: string, interval: "monthly" | "yearly", context: { signal: AbortSignal }) {
    if (onChoosePlan) return onChoosePlan(plan, interval, context);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => { context.signal.removeEventListener("abort", abort); resolve(); }, 250);
      function abort() { clearTimeout(timer); reject(new DOMException("Cancelled", "AbortError")); }
      if (context.signal.aborted) abort(); else context.signal.addEventListener("abort", abort, { once: true });
    });
    if (failure.current) { failure.current = false; setFailNext(false); throw new Error("The plan could not be saved. Try choosing it again."); }
  }
  return <div className="pk-website-content-example">
    <style>{`
      .pk-website-content-example { container: fieldwork / inline-size; min-inline-size: 0; background: var(--pk-color-surface); border: var(--pk-border-width-hairline) solid var(--pk-color-border); border-radius: var(--pk-radius-xl); overflow: clip; }
      .pk-website-content-example > [tabindex="-1"]:focus-visible { outline: var(--pk-border-width-thick) solid var(--pk-color-ring); outline-offset: calc(-1 * var(--pk-border-width-thick)); }
      .pk-website-content-example .pk-fieldwork-header { padding-block: var(--pk-space-5); border-block-end: var(--pk-border-width-hairline) solid var(--pk-color-border); }
      .pk-fieldwork-header .pk-resource-pages { margin: 0; }
      .pk-fieldwork-header strong { font-size: var(--pk-font-size-lg); letter-spacing: var(--pk-font-letter-spacing-tight); }
      .pk-fieldwork-header nav { display: flex; min-inline-size: 0; flex-wrap: wrap; gap: var(--pk-space-1); }
      .pk-website-content-example .pk-fieldwork-hero { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); align-items: center; gap: var(--pk-space-8); padding-block: var(--pk-space-16); }
      .pk-fieldwork-hero h2 { font-size: var(--pk-font-size-4xl); max-width: 18ch; margin-block: var(--pk-space-4) var(--pk-space-6); }
      .pk-fieldwork-hero-copy > p:not(.pk-content-eyebrow) { max-width: 42ch; color: var(--pk-color-fg-muted); margin-block: 0 var(--pk-space-6); }
      .pk-fieldwork-hero-art { margin: 0; }
      .pk-fieldwork-hero-art img { display: block; width: 100%; height: auto; border-radius: var(--pk-radius-lg); }
      .pk-fieldwork-hero-art figcaption { margin-block-start: var(--pk-space-3); color: var(--pk-color-fg-muted); font-size: var(--pk-font-size-xs); }
      .pk-fieldwork-note { min-width: 0; border: var(--pk-border-width-hairline) solid var(--pk-color-border); border-radius: var(--pk-radius-lg); background: var(--pk-color-bg-muted); overflow: hidden; }
      .pk-fieldwork-note-top { display: flex; flex-wrap: wrap; gap: var(--pk-space-3); justify-content: space-between; align-items: center; padding: var(--pk-space-4) var(--pk-space-5); font-size: var(--pk-font-size-xs); color: var(--pk-color-fg-muted); border-block-end: var(--pk-border-width-hairline) solid var(--pk-color-border); }
      .pk-fieldwork-note-status { color: var(--pk-color-fg); font-weight: var(--pk-font-weight-medium); }
      .pk-fieldwork-note-body { padding: var(--pk-space-6); background: var(--pk-color-surface); }
      .pk-fieldwork-note-body h3 { margin-block: var(--pk-space-2) var(--pk-space-4); font-size: var(--pk-font-size-2xl); letter-spacing: var(--pk-font-letter-spacing-tight); }
      .pk-fieldwork-note-body h4 { font-size: var(--pk-font-size-sm); margin-block: var(--pk-space-6) var(--pk-space-3); }
      .pk-fieldwork-note-body p, .pk-fieldwork-note-body li { font-size: var(--pk-font-size-sm); line-height: var(--pk-font-line-height-relaxed); }
      .pk-fieldwork-note-body > p { color: var(--pk-color-fg-muted); }
      .pk-fieldwork-note-body ul { padding-inline-start: var(--pk-space-5); }
      .pk-fieldwork-note-owner { display: flex; align-items: center; gap: var(--pk-space-3); padding: var(--pk-space-4) var(--pk-space-5); font-size: var(--pk-font-size-xs); }
      .pk-fieldwork-note-avatar { display: grid; place-items: center; width: var(--pk-space-8); height: var(--pk-space-8); border: var(--pk-border-width-hairline) solid var(--pk-color-border); border-radius: var(--pk-radius-circle); background: var(--pk-color-surface); font-weight: var(--pk-font-weight-medium); }
      .pk-fieldwork-note-owner small { display: block; font-size: inherit; color: var(--pk-color-fg-muted); }
      .pk-website-content-example .pk-testimonials { background: var(--pk-color-bg-muted); }
      .pk-website-content-example .pk-testimonial { background: transparent; }
      .pk-website-content-example .pk-fieldwork-footer { border-block-start: var(--pk-border-width-hairline) solid var(--pk-color-border); display: flex; flex-wrap: wrap; gap: var(--pk-space-6); justify-content: space-between; align-items: start; }
      .pk-fieldwork-footer > div { max-width: 50ch; }
      .pk-fieldwork-footer p { font-size: var(--pk-font-size-xs); color: var(--pk-color-fg-muted); }
      .pk-website-content-example .pk-fieldwork-demo-controls { padding-block: var(--pk-space-3); }
      @container fieldwork (max-width: 767px) { .pk-website-content-example .pk-fieldwork-hero { grid-template-columns: minmax(0, 1fr); padding-block: var(--pk-space-10); } .pk-fieldwork-hero-art { max-width: var(--pk-layout-reading); } }
      @container fieldwork (max-width: 639px) { .pk-fieldwork-hero h2 { font-size: var(--pk-font-size-3xl); } .pk-fieldwork-header nav .pk-button { padding-inline: var(--pk-space-2); } }
    `}</style>
    <header className="pk-content-section pk-fieldwork-header"><div className="pk-resource-pages"><strong>{name}</strong><nav aria-label={`${name} website`}><Button variant="link" onClick={() => navigate("resources")}>Resources</Button><Button variant="link" onClick={() => navigate("about")}>About</Button><Button variant="link" onClick={() => navigate(studio ? "work" : "pricing")}>{studio ? "Our work" : "Pricing"}</Button></nav></div></header>
    <section className="pk-content-section pk-fieldwork-hero"><div className="pk-fieldwork-hero-copy"><p className="pk-content-eyebrow">Fictional website example</p><h2>{studio ? "Design work, from first sketch to handoff" : "Keep project notes where your team can find them"}</h2><p>{studio ? "Our sample studio designs documents, websites, and the tools teams use each day." : "Collect decisions, assign reviews, and keep a record of what changed."}</p><Button onClick={() => navigate(studio ? "work" : "pricing")}>{studio ? "View sample work" : "Compare plans"}</Button></div>{studio ? <figure className="pk-fieldwork-hero-art"><img src={gallery[0]!.src} width="640" height="480" alt="Geometric workshop poster in sage and ochre" /><figcaption>Studies in shape, structure, and shared work.</figcaption></figure> : <article className="pk-fieldwork-note" aria-label="Example project note"><div className="pk-fieldwork-note-top"><span>Projects / Website refresh</span><span className="pk-fieldwork-note-status">In review</span></div><div className="pk-fieldwork-note-body"><p className="pk-content-eyebrow"><bdi>Project journal · 16 November</bdi></p><h3>Weekly review</h3><p>The first draft of the website brief is ready for review.</p><h4>Decisions</h4><ul><li>Keep the project brief beside the working files.</li><li>Record feedback before the next review.</li></ul><h4>Next action</h4><p>Ari will share the updated brief with the team on Thursday.</p></div><div className="pk-fieldwork-note-owner"><span className="pk-fieldwork-note-avatar" aria-hidden="true">AS</span><span>Ari Stone<small>Document owner</small></span></div></article>}</section>
    <LogoStrip label="Example organizations" logos={[{ id: "north", name: "North Studio" }, { id: "atelier", name: "Atelier" }, { id: "paper", name: "Paper Office" }]} />
    <div id={`${id}-work`} tabIndex={-1}><ImageGallery title="Selected work" images={gallery} /></div>
    <Testimonials title="Sample customer feedback" items={[
      { id: "mira", quote: "We keep the review notes beside the brief, so the next person can follow the decisions.", name: "Mira Chen", role: "Fictional project lead" },
      { id: "leo", quote: "The handoff checklist gives us a place to record the questions that still need an answer.", name: "Leo Martin", role: "Fictional studio manager" },
    ]} />
    {!studio ? <div id={`${id}-pricing`} tabIndex={-1}>
      <PricingComparison title="Choose a plan" description={<p>Example prices. No payment is taken.</p>} plans={plans} features={features} onChoose={choose} />
      {!onChoosePlan ? <div className="pk-content-section pk-fieldwork-demo-controls"><Checkbox label="Fail next plan selection" checked={failNext} onCheckedChange={value => { failure.current = value === true; setFailNext(value === true); }} /></div> : null}
    </div> : null}
    <div id={`${id}-resources`} tabIndex={-1}><ResourceIndex title="Resources and case studies" resources={resources} pageSize={3} onOpen={resource => { articleTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; setArticle(resource); }} /></div>
    <div id={`${id}-about`} tabIndex={-1}><TeamSection title="About the team" description={<p>Sample team profiles for a small product and design studio.</p>} members={[
      { id: "ari", name: "Ari Stone", role: "Product design", bio: "Works on navigation, editing, and the details of everyday tools." },
      { id: "sam", name: "Sam Rivera", role: "Engineering", bio: "Builds the interfaces and integrations that carry a project into production." },
    ]} /></div>
    <footer className="pk-content-section pk-fieldwork-footer"><div><strong>{name}</strong><p>The organizations, people and customer quotes in this example are fictional.</p></div><Button variant="link" onClick={() => navigate("resources")}>Browse resources</Button></footer>
    <Dialog open={article !== null} onOpenChange={open => { if (!open) setArticle(null); }}><DialogContent onCloseAutoFocus={event => { if (articleTrigger.current?.isConnected) { event.preventDefault(); articleTrigger.current.focus(); } }}><DialogTitle>{article?.title}</DialogTitle><DialogDescription>{article?.description}</DialogDescription><p>{resources.find(resource => resource.id === article?.id)?.body}</p></DialogContent></Dialog>
  </div>;
}
