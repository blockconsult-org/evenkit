"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "./button.js";
import { Spinner } from "./feedback.js";
import { classes } from "./classes.js";
import { Image } from "./image.js";
import { safeChatUrl } from "./rich-chat-urls.js";
import { Check, Minus, Quote } from "lucide-react";
import { LocaleDirectionProvider, useComponentLabels, useLocaleDirection } from "./localization.js";

export type PricingInterval = "monthly" | "yearly";
export interface PricingComparisonLabels {
  billingInterval: string; monthly: string; yearly: string; recommended: string; included: string; notIncluded: string; empty: string; error: string;
  choose: (name: string) => string;
  selected: (interval: PricingInterval) => string;
  saved: (name: string) => string;
}
declare module "./localization.js" { interface KitMessageCatalog { pricingComparison: PricingComparisonLabels } }
const pricingLabels: PricingComparisonLabels = { billingInterval: "Billing interval", monthly: "Monthly", yearly: "Yearly", recommended: "Recommended", included: "Included", notIncluded: "Not included", empty: "No plans are available.", error: "The plan could not be selected. Try again.", choose: name => `Choose ${name}`, selected: interval => `Selected · ${interval === "monthly" ? "Monthly" : "Yearly"}`, saved: name => `${name} selected. Your selection has been saved.` };
interface WebsiteContentDirection { dir?: "ltr" | "rtl" | "auto" }

export interface PricingFeature { id: string; label: string }
export interface PricingPlan {
  id: string;
  name: string;
  description: string;
  monthly: string;
  yearly: string;
  features: Readonly<Record<string, string | boolean>>;
  recommended?: boolean;
}
export interface PricingComparisonProps extends WebsiteContentDirection {
  labels?: Partial<PricingComparisonLabels>;
  title: string;
  description?: ReactNode;
  plans: readonly PricingPlan[];
  features: readonly PricingFeature[];
  onChoose: (planId: string, interval: "monthly" | "yearly", context: { signal: AbortSignal }) => Promise<void>;
  /** Change when switching billing accounts to abort a pending selection. */
  contextKey?: string;
  className?: string;
}
export function PricingComparison({ contextKey = "pricing", ...props }: PricingComparisonProps) {
  return <PricingComparisonContent key={contextKey} {...props} />;
}
function PricingComparisonContent({ title, description, plans, features, onChoose, className, labels: overrides, dir: suppliedDir }: Omit<PricingComparisonProps, "contextKey">) {
  const labels = useComponentLabels("pricingComparison", pricingLabels, overrides);
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const id = useId();
  const [interval, setInterval] = useState<"monthly" | "yearly">("monthly");
  const [pending, setPending] = useState<string | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; message?: string } | null>(null);
  const [selection, setSelection] = useState<{ id: string; interval: "monthly" | "yearly" } | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  async function choose(plan: PricingPlan) {
    if (request.current) return;
    const controller = new AbortController(); request.current = controller;
    setPending(plan.id); setError(null); setSavedName(null);
    try {
      await onChoose(plan.id, interval, { signal: controller.signal });
      if (!controller.signal.aborted) {
        setSelection({ id: plan.id, interval });
        setSavedName(plan.name);
      }
    } catch (reason) {
      if (!controller.signal.aborted) setError({ id: plan.id, ...(reason instanceof Error && reason.message.trim() ? { message: reason.message } : {}) });
    } finally {
      if (request.current === controller) { request.current = null; setPending(null); }
    }
  }
  return <LocaleDirectionProvider dir={dir}><section className={classes("pk-content-section pk-pricing", className)} dir={dir} aria-labelledby={id}>
    <div className="pk-pricing-heading">
    <header className="pk-content-intro"><h2 id={id}>{title}</h2>{description}</header>
    {plans.length ? <fieldset className="pk-pricing-interval" disabled={pending !== null}><legend>{labels.billingInterval}</legend>
      {(["monthly", "yearly"] as const).map(value => <label key={value} data-selected={interval === value || undefined}><input type="radio" name={`${id}-interval`} checked={interval === value} onChange={() => { setInterval(value); setSavedName(null); setError(null); }} /><span>{value === "monthly" ? labels.monthly : labels.yearly}</span></label>)}
    </fieldset> : null}</div>
    <div className="pk-content-grid">{plans.map(plan => <article className="pk-content-card pk-pricing-plan" data-recommended={plan.recommended || undefined} data-selected={selection?.id === plan.id && selection.interval === interval || undefined} key={plan.id}>
      <div className="pk-pricing-plan-heading"><div><h3>{plan.name}</h3>{plan.recommended ? <span className="pk-pricing-recommendation">{labels.recommended}</span> : null}</div><p>{plan.description}</p></div>
      <p className="pk-pricing-price"><bdi>{interval === "monthly" ? plan.monthly : plan.yearly}</bdi></p>
      {features.length ? <ul>{features.map(feature => <li key={feature.id}><span>{feature.label}</span><strong>{typeof plan.features[feature.id] === "boolean" ? plan.features[feature.id] ? <Check aria-hidden="true" /> : <Minus aria-hidden="true" /> : null}<bdi>{featureValue(plan.features[feature.id], labels)}</bdi></strong></li>)}</ul> : null}
      <div className="pk-pricing-plan-action">
        {selection?.id === plan.id && selection.interval === interval ? <p className="pk-pricing-saved"><Check aria-hidden="true" />{labels.selected(interval)}</p> : null}
        {error?.id === plan.id ? <p className="pk-content-result" role="alert">{error.message ?? labels.error}</p> : null}
        <Button aria-busy={pending === plan.id || undefined} aria-disabled={pending !== null || undefined}
          startIcon={pending === plan.id ? <Spinner aria-hidden="true" /> : null}
          variant={plan.recommended ? "primary" : "outline"} onClick={() => void choose(plan)}>{labels.choose(plan.name)}</Button>
      </div>
    </article>)}</div>
    {!plans.length ? <p>{labels.empty}</p> : null}
    <p className="pk-visually-hidden" role="status">{savedName === null ? "" : labels.saved(savedName)}</p>
  </section></LocaleDirectionProvider>;
}
function featureValue(value: string | boolean | undefined, labels: PricingComparisonLabels) { return value === true ? labels.included : value === false || value === undefined ? labels.notIncluded : value; }

export interface WebsiteTestimonial { id: string; quote: string; name: string; role?: string; portrait?: string }
export interface TestimonialsProps extends WebsiteContentDirection { title: string; items: readonly WebsiteTestimonial[]; description?: ReactNode; className?: string }
export function Testimonials({ title, items, description, className, dir: suppliedDir }: TestimonialsProps) {
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const id = useId();
  return <LocaleDirectionProvider dir={dir}><section className={classes("pk-content-section pk-testimonials", className)} dir={dir} aria-labelledby={id}>
    <header className="pk-content-intro"><h2 id={id}>{title}</h2>{description}</header>
    <div className="pk-content-grid">{items.map(item => <figure className="pk-content-card pk-testimonial" key={item.id}>
      <Quote className="pk-testimonial-mark" aria-hidden="true" /><blockquote><p>{item.quote}</p></blockquote><figcaption>{item.portrait ? <Image className="pk-content-portrait" src={item.portrait} alt="" aspectRatio={1} /> : null}<div><strong>{item.name}</strong>{item.role ? <span>{item.role}</span> : null}</div></figcaption>
    </figure>)}</div>
  </section></LocaleDirectionProvider>;
}

export interface WebsiteLogo { id: string; name: string; src?: string; href?: string }
export interface LogoStripProps extends WebsiteContentDirection { label: string; logos: readonly WebsiteLogo[]; className?: string }
export function LogoStrip({ label, logos, className, dir: suppliedDir }: LogoStripProps) {
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  return <section className={classes("pk-logo-strip", className)} dir={dir} aria-label={label}><p>{label}</p><ul>{logos.map(logo => {
    const href = safeChatUrl(logo.href);
    const content = logo.src ? <img src={logo.src} alt={logo.name} loading="lazy" /> : <span>{logo.name}</span>;
    return <li key={logo.id}>{href ? <a href={href}>{content}</a> : content}</li>;
  })}</ul></section>;
}

export interface WebsiteTeamMember { id: string; name: string; role: string; bio?: string; portrait?: string; href?: string }
export interface TeamSectionProps extends WebsiteContentDirection { title: string; description: ReactNode; members: readonly WebsiteTeamMember[]; className?: string }
export function TeamSection({ title, description, members, className, dir: suppliedDir }: TeamSectionProps) {
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  const id = useId();
  return <LocaleDirectionProvider dir={dir}><section className={classes("pk-content-section pk-team-section", className)} dir={dir} aria-labelledby={id}>
    <header className="pk-content-intro"><h2 id={id}>{title}</h2>{description}</header>
    <div className="pk-content-grid">{members.map(member => <article key={member.id} className="pk-content-card pk-team-member">
      {member.portrait ? <Image src={member.portrait} alt={member.name} aspectRatio={1} /> : <div className="pk-team-initials" aria-hidden="true">{member.name.split(/\s+/).slice(0, 2).map(word => word[0]).join("")}</div>}
      <div><h3>{safeChatUrl(member.href) ? <a href={safeChatUrl(member.href)}>{member.name}</a> : member.name}</h3><p className="pk-content-eyebrow">{member.role}</p>{member.bio ? <p>{member.bio}</p> : null}</div>
    </article>)}</div>
  </section></LocaleDirectionProvider>;
}
