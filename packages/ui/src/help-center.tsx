"use client";

import { useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type FormEvent } from "react";
import { Button } from "./button.js";
import { TextField, TextareaField } from "./field.js";
import { ActionMessage } from "./feedback.js";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./dialog.js";
import { ChatMarkdown } from "./chat-markdown.js";
import { SearchResults, useSearchResults, type SearchFacet, type SearchLoader, type SearchRequestContext, type SearchResultsLabels } from "./search-results.js";
import { ArrowLeftIcon, ArrowRightIcon, CircleHelpIcon, FileTextIcon, MessageSquareIcon } from "./icons.js";
import { classes } from "./classes.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";
import { useDeferredFocus } from "./use-deferred-focus.js";

export interface HelpArticle { id: string; title: string; content: string }
export interface HelpCategory { id: string; label: string; articles: readonly Pick<HelpArticle, "id" | "title">[] }
export interface SupportRequest { name: string; email: string; subject: string; message: string }
export interface SupportReceipt { reference: string; message?: string }
export type SupportSender = (request: SupportRequest, context: SearchRequestContext) => Promise<SupportReceipt>;
export interface SupportContactLabels {
  name: string; email: string; subject: string; message: string; send: string; sendAnother: string;
  success: string; reference: string; cancelled: string; cancel: string;
}
export interface SupportContactMessages extends SupportContactLabels { invalidReceipt: string; failed: string }
type SupportFailure = "invalidReceipt" | "failed" | { message: string } | null;
const supportDefaults: SupportContactMessages = {
  name: "Your name", email: "Email address", subject: "Subject", message: "How can we help?", send: "Send request",
  sendAnother: "Send another request", success: "Your request has been sent.", reference: "Reference", cancel: "Cancel sending",
  cancelled: "Sending was cancelled. Your message is still here. Check for a confirmation before sending again.",
  invalidReceipt: "The support service did not provide a reference. Check your inbox before trying again.", failed: "Your request could not be sent. Try again.",
};

export interface SupportContactProps extends Omit<ComponentPropsWithoutRef<"form">, "onSubmit" | "children"> {
  onSend: SupportSender;
  labels?: Partial<SupportContactMessages>;
}

export function SupportContact({ onSend, labels, className, ...props }: SupportContactProps) {
  const text = useComponentLabels("supportContact", supportDefaults, labels);
  const dir = useLocaleDirection();
  const [values, setValues] = useState<SupportRequest>({ name: "", email: "", subject: "", message: "" });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<SupportFailure>(null);
  const [cancelled, setCancelled] = useState(false);
  const [receipt, setReceipt] = useState<SupportReceipt | null>(null);
  const request = useRef<AbortController | null>(null);
  const success = useRef<HTMLDivElement>(null);
  const firstField = useRef<HTMLInputElement>(null);
  const focus = useDeferredFocus();
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  useEffect(() => { if (receipt) focus.restore(success.current); }, [receipt, focus.restore]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    focus.capture(event.currentTarget);
    const controller = new AbortController();
    request.current = controller;
    setPending(true); setError(null); setCancelled(false);
    try {
      const result = await onSend({ name: values.name.trim(), email: values.email.trim(), subject: values.subject.trim(), message: values.message.trim() }, { signal: controller.signal });
      if (controller.signal.aborted || request.current !== controller) return;
      if (!result || typeof result.reference !== "string" || !result.reference.trim()) { focus.clear(); setError("invalidReceipt"); return; }
      setReceipt(result);
    } catch (error: unknown) {
      if (!controller.signal.aborted && request.current === controller) { focus.clear(); setError(error instanceof Error && error.message.trim() ? { message: error.message } : "failed"); }
    } finally {
      if (request.current === controller) { request.current = null; setPending(false); }
    }
  }
  function change(field: keyof SupportRequest, value: string) { setValues(current => ({ ...current, [field]: value })); setCancelled(false); }
  return <LocaleDirectionProvider dir={props.dir}><form {...props} dir={props.dir ?? dir} className={classes("pk-support-contact", className)} onSubmit={event => void submit(event)}>
    {receipt ? <>
      <div ref={success} tabIndex={-1}><ActionMessage tone="success" heading={text.success}>{receipt.message}<p>{text.reference}: <strong>{receipt.reference}</strong></p></ActionMessage></div>
      <Button variant="outline" onClick={() => { setReceipt(null); setValues({ name: "", email: "", subject: "", message: "" }); requestAnimationFrame(() => firstField.current?.focus()); }}>{text.sendAnother}</Button>
    </> : <>
      <div className="pk-support-contact-identity"><TextField ref={firstField} label={text.name} autoComplete="name" required maxLength={120} pattern=".*\S.*" value={values.name} disabled={pending} onChange={event => change("name", event.target.value)} />
      <TextField label={text.email} type="email" autoComplete="email" required maxLength={254} value={values.email} disabled={pending} onChange={event => change("email", event.target.value)} /></div>
      <TextField label={text.subject} required maxLength={200} pattern=".*\S.*" value={values.subject} disabled={pending} onChange={event => change("subject", event.target.value)} />
      <TextareaField rows={6} label={text.message} required minLength={10} maxLength={10000} value={values.message} disabled={pending} onChange={event => change("message", event.target.value)} />
      {error ? <ActionMessage tone="error">{typeof error === "string" ? text[error] : error.message}</ActionMessage> : null}
      {cancelled ? <ActionMessage tone="info">{text.cancelled}</ActionMessage> : null}
      <div className="pk-support-contact-actions"><Button type="submit" startIcon={<MessageSquareIcon />} loading={pending} disabled={!values.name.trim() || !values.subject.trim() || values.message.trim().length < 10}>{text.send}</Button>{pending ? <Button variant="outline" onClick={() => { focus.clear(); request.current?.abort(); request.current = null; setPending(false); setCancelled(true); }}>{text.cancel}</Button> : null}</div>
    </>}
  </form></LocaleDirectionProvider>;
}

export interface HelpCenterLabels {
  title: string; browse: string; back: string; loadingArticle: string; retryArticle: string;
  contact: string; contactDescription: string; closeContact: string;
  description?: string; related?: string; articleSupport?: string;
}
export interface HelpCenterMessages extends HelpCenterLabels { wrongArticle: string; failedArticle: string }
type ArticleFailure = "wrongArticle" | "failedArticle" | { message: string } | null;
declare module "./localization.js" { interface KitMessageCatalog { supportContact: SupportContactMessages; helpCenter: HelpCenterMessages } }
const helpDefaults: HelpCenterMessages = {
  title: "Help center", description: "Search articles or browse a topic to find the help you need.", related: "Related articles", browse: "Browse topics", back: "Back to search", loadingArticle: "Loading article…", retryArticle: "Retry article",
  contact: "Contact support", contactDescription: "Tell us what happened and how to reach you.", closeContact: "Close support form",
  wrongArticle: "The help service returned a different article. Try again.", failedArticle: "This article could not be loaded.",
  articleSupport: "Need help with this article?",
};
export interface HelpCenterProps extends Omit<ComponentPropsWithoutRef<"section">, "children" | "title"> {
  /** Remounts the session when account, permissions or knowledge-base revision changes. */
  contextKey: string;
  categories: readonly HelpCategory[];
  facets?: readonly SearchFacet[];
  onSearch: SearchLoader;
  onLoadArticle: (id: string, context: SearchRequestContext) => Promise<HelpArticle>;
  onContact: SupportSender;
  pageSize?: number;
  labels?: Partial<HelpCenterMessages>;
  searchLabels?: Partial<SearchResultsLabels>;
  supportLabels?: Partial<SupportContactMessages>;
}

export function HelpCenter(props: HelpCenterProps) { return <HelpCenterSession key={props.contextKey} {...props} />; }

function HelpCenterSession({ contextKey, categories, facets, onSearch, onLoadArticle, onContact, pageSize = 6, labels, searchLabels, supportLabels, className, ...props }: HelpCenterProps) {
  const text = useComponentLabels("helpCenter", helpDefaults, labels);
  const { locale } = useLocale();
  const dir = useLocaleDirection();
  const id = useId();
  const search = useSearchResults({ contextKey, load: onSearch, pageSize });
  const [selected, setSelected] = useState<string | null>(null);
  const [article, setArticle] = useState<HelpArticle | null>(null);
  const [articleError, setArticleError] = useState<ArticleFailure>(null);
  const [articleAttempt, setArticleAttempt] = useState(0);
  const [contactOpen, setContactOpen] = useState(false);
  const [expandedTopics, setExpandedTopics] = useState<readonly string[]>([]);
  const articleLoader = useRef(onLoadArticle);
  articleLoader.current = onLoadArticle;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const articleTitle = useRef<HTMLHeadingElement>(null);
  const articleTrigger = useRef<HTMLElement | null>(null);
  const supportTrigger = useRef<HTMLButtonElement | null>(null);
  const searchHeading = useRef<HTMLDivElement>(null);
  const focus = useDeferredFocus();
  useEffect(() => {
    setArticle(null); setArticleError(null);
    if (!selected) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const result = await articleLoader.current(selected, { signal: controller.signal });
        if (controller.signal.aborted || selectedRef.current !== selected) return;
        if (!result || result.id !== selected) { focus.clear(); setArticleError("wrongArticle"); return; }
        setArticle(result);
      } catch (error: unknown) {
        if (!controller.signal.aborted && selectedRef.current === selected) { focus.clear(); setArticleError(error instanceof Error && error.message.trim() ? { message: error.message } : "failedArticle"); }
      }
    })();
    return () => controller.abort();
  }, [selected, articleAttempt, focus.clear]);
  useEffect(() => { if (article) focus.restore(articleTitle.current); }, [article, focus.restore]);
  function openArticle(articleId: string) {
    if (searchHeading.current) focus.capture(searchHeading.current);
    articleTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelected(articleId);
    const category = categories.find(group => group.articles.some(item => item.id === articleId));
    if (category) setExpandedTopics(current => current.includes(category.id) ? current : [...current, category.id]);
  }
  function back() {
    focus.clear();
    setSelected(null);
    requestAnimationFrame(() => { if (articleTrigger.current?.isConnected) articleTrigger.current.focus(); else searchHeading.current?.querySelector<HTMLElement>("input")?.focus(); });
  }
  const articleCategory = categories.find(category => category.articles.some(item => item.id === selected));
  return <LocaleDirectionProvider dir={props.dir}><section {...props} dir={props.dir ?? dir} className={classes("pk-help-center", className)} aria-labelledby={`${id}-title`}>
    <header className="pk-help-header"><div className="pk-help-introduction"><span className="pk-help-symbol" aria-hidden="true"><CircleHelpIcon size="lg" /></span><div><h2 id={`${id}-title`}>{text.title}</h2>{text.description ? <p>{text.description}</p> : null}</div></div>
      <Dialog open={contactOpen} onOpenChange={setContactOpen}><DialogTrigger asChild><Button variant="outline" startIcon={<MessageSquareIcon />} onClick={() => { supportTrigger.current = null; }}>{text.contact}</Button></DialogTrigger><DialogContent closeLabel={text.closeContact} className="pk-help-support-dialog" onCloseAutoFocus={event => { if (supportTrigger.current?.isConnected) { event.preventDefault(); supportTrigger.current.focus(); } }}>
        <DialogHeader><DialogTitle>{text.contact}</DialogTitle><DialogDescription>{text.contactDescription}</DialogDescription></DialogHeader>
        {contactOpen ? <SupportContact onSend={onContact} {...(supportLabels ? { labels: supportLabels } : {})} /> : null}
      </DialogContent></Dialog>
    </header>
    <div className="pk-help-layout">
    <div className="pk-help-content" ref={searchHeading}>
      <div hidden={selected !== null}><SearchResults query={search.query} items={search.data?.items ?? []} total={search.data?.total ?? 0} page={search.page} pageSize={search.pageSize} selectedFacets={search.facets}
        {...(facets ? { facets } : {})} loading={search.loading} error={search.error} onQueryChange={search.setQuery} onFacetChange={search.setFacets} onPageChange={search.setPage} onSelect={item => openArticle(item.id)} onRetry={search.retry} {...(searchLabels ? { labels: searchLabels } : {})} /></div>
      {selected ? <article className="pk-help-article"><Button className="pk-help-article-back" variant="ghost" size="sm" startIcon={<ArrowLeftIcon />} onClick={back}>{text.back}</Button>
        {article?.id === selected ? <><header className="pk-help-article-header">{articleCategory ? <p className="pk-help-eyebrow"><FileTextIcon size="sm" aria-hidden="true" />{articleCategory.label}</p> : null}<h2 ref={articleTitle} tabIndex={-1}>{article.title}</h2></header><ChatMarkdown content={article.content} />{articleCategory && articleCategory.articles.length > 1 ? <aside className="pk-help-related"><h3>{text.related}</h3><ul>{articleCategory.articles.filter(item => item.id !== selected).map(item => <li key={item.id}><button type="button" onClick={() => openArticle(item.id)}><span>{item.title}</span><ArrowRightIcon size="sm" aria-hidden="true" /></button></li>)}</ul></aside> : null}</> : articleError ? <ActionMessage tone="error" actions={<Button variant="outline" onClick={event => { focus.capture(event.currentTarget); setArticleAttempt(value => value + 1); }}>{text.retryArticle}</Button>}>{typeof articleError === "string" ? text[articleError] : articleError.message}</ActionMessage> : <p role="status">{text.loadingArticle}</p>}
        {article?.id === selected ? <footer className="pk-help-article-support"><p>{text.articleSupport}</p><Button variant="outline" size="sm" startIcon={<MessageSquareIcon size="sm" />} onClick={event => { supportTrigger.current = event.currentTarget; setContactOpen(true); }}>{text.contact}</Button></footer> : null}
      </article> : null}
    </div>
    <nav aria-label={text.browse} className="pk-help-navigation"><h3>{text.browse}</h3>{categories.map(category => <details key={category.id} open={expandedTopics.includes(category.id)} onToggle={event => { const open = event.currentTarget.open; setExpandedTopics(current => open === current.includes(category.id) ? current : open ? [...current, category.id] : current.filter(id => id !== category.id)); }}>
      <summary><span>{category.label}</span><span className="pk-help-topic-count" aria-hidden="true">{category.articles.length.toLocaleString(locale)}</span></summary><ul>{category.articles.map(item => <li key={item.id}><button type="button" aria-current={selected === item.id ? "page" : undefined} onClick={() => openArticle(item.id)}>{item.title}</button></li>)}</ul>
    </details>)}</nav></div>
  </section></LocaleDirectionProvider>;
}
