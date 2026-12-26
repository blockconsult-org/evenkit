import { useEffect, useRef, useState } from "react";
import {
  Button, CookieIcon, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader,
  DialogTitle, DialogTrigger, FileTextIcon, ShieldIcon,
} from "@evenkit/ui";
import { companyUrl, policies, projectUrl, type Policy } from "./site-info";
import { preferenceEvent, storedKeys, type StorageGroup } from "./site-storage";
import "./policy-content.css";

const icons = { privacy: ShieldIcon, "cookie-policy": CookieIcon, legal: FileTextIcon };

function Contact() {
  return <a href="mailto:info@blockconsult.org">info@blockconsult.org</a>;
}

function Privacy() {
  return <>
    <p className="policy-lead">You can browse Evenkit without an account. Search and interactive examples run in your browser.</p>
    <h2>Who handles your data</h2>
    <p>Block Consult GmbH in Zug, Switzerland operates evenkit.dev and is responsible for how this site handles personal data. You can reach us at <Contact /> or at the address in our <a href="#legal">legal notice</a>.</p>
    <h2>When you visit</h2>
    <p>Vercel hosts Evenkit. To deliver files, keep the site available and investigate abuse, Vercel processes technical details such as your IP address, the requested URL, the time of the request and browser information. Your browser may also send the address of the referring page.</p>
    <p>Vercel may process this information outside Switzerland, including in the United States. Its <a href="https://vercel.com/legal/dpa">data processing terms</a> describe international transfers, safeguards and retention. Evenkit uses no advertising pixels or visitor analytics.</p>
    <h2>When you try an example</h2>
    <p>The catalog filters searches locally. Demo forms, file previews and chat examples simulate app behavior. They do not send your entries to Block Consult or an AI service. Use sample data, especially on a shared device.</p>
    <p>Some examples keep drafts or saved views in this browser. You can review what gets saved and <a href="#cookie-policy">clear local data</a> at any time.</p>
    <h2>Contact and privacy requests</h2>
    <p>If you email us, we use your address and message to handle your request. We keep correspondence as needed to resolve it and meet applicable recordkeeping obligations.</p>
    <p>To request access, correction or deletion of your personal data, email <Contact />. You can also contact the <a href="https://www.edoeb.admin.ch/en">Swiss data protection authority</a>.</p>
  </>;
}

const groups = [
  {
    key: "settings", label: "Site preferences", action: "Reset preferences",
    description: "Theme, light or dark mode, corner style, sidebar size and the sections you expand or collapse.",
    warning: "This restores Evenkit’s default appearance and navigation in this browser. Your saved demo data will stay here.",
  },
  {
    key: "demos", label: "Example data", action: "Delete example data",
    description: "Document drafts, saved views, onboarding progress, example settings, project boards and calendar edits.",
    warning: "This permanently removes saved example data and drafts from this browser. Your site preferences will stay the same.",
  },
] as const;

function readStorage() {
  try { return storedKeys(); }
  catch { return null; }
}

function StorageControls({ onReset }: { onReset: () => void }) {
  const [keys, setKeys] = useState(readStorage);
  const [message, setMessage] = useState("");
  const outcome = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const refresh = () => { setKeys(readStorage()); setMessage(""); };
    window.addEventListener("storage", refresh);
    window.addEventListener(preferenceEvent, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(preferenceEvent, refresh);
    };
  }, []);

  function clear(group: StorageGroup) {
    try {
      for (const key of storedKeys()[group]) localStorage.removeItem(key);
      if (group === "settings") onReset();
      setMessage(group === "settings" ? "Site preferences reset." : "Saved example data deleted.");
    } catch {
      setMessage("Some data could not be removed. Use your browser’s site data settings to clear it.");
    }
    setKeys(readStorage());
  }

  return <section className="policy-storage" aria-labelledby="storage-title">
    <h2 id="storage-title">Manage data in this browser</h2>
    <div className="policy-storage-list">
      {groups.map(({ key, label, action, description, warning }) => {
        const count = keys?.[key].length ?? 0;
        return <div key={key} className="policy-storage-row">
          <div>
            <h3>{label}</h3>
            <p>{description}</p>
            <span>{!keys ? "Storage unavailable" : count ? `${count} saved ${count === 1 ? "entry" : "entries"}` : "Nothing saved"}</span>
          </div>
          <Dialog onOpenChange={open => { if (open) setMessage(""); }}>
            <DialogTrigger asChild><Button disabled={!count} size="sm" variant="outline">{action}</Button></DialogTrigger>
            <DialogContent onCloseAutoFocus={event => {
              if (!outcome.current?.textContent) return;
              event.preventDefault();
              outcome.current.focus();
            }}>
              <DialogHeader>
                <DialogTitle>{action}?</DialogTitle>
                <DialogDescription>{warning}</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                <DialogClose asChild><Button variant="destructive" onClick={() => clear(key)}>{action}</Button></DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>;
      })}
    </div>
    <p ref={outcome} tabIndex={-1} role="status">{message}</p>
  </section>;
}

function Cookies({ onReset }: { onReset: () => void }) {
  return <>
    <p className="policy-lead">Evenkit uses no cookies for browsing, analytics or advertising. It saves your choices and some example data in your browser’s local storage.</p>
    <StorageControls onReset={onReset} />
    <h2>How local storage works</h2>
    <p>Evenkit remembers settings when you change them. Some examples also save progress as you work so you can return to it later. Your browser keeps these entries on this device and does not send them with page requests.</p>
    <h2>How long data stays</h2>
    <p>Local storage has no automatic expiry. Entries stay until you replace or remove them, an example clears its draft, or your browser clears site data. Anyone using the same browser profile may see saved examples.</p>
    <p>To prevent future saves, block site data for evenkit.dev in your browser. You can still browse the catalog, but settings and drafts may be lost when you leave. Read the <a href="#privacy">privacy policy</a> for details about hosting.</p>
  </>;
}

function Legal() {
  return <>
    <p className="policy-lead">Evenkit is a free catalog of React components, design tokens and layouts provided by <a href={companyUrl}>Block Consult GmbH</a>.</p>
    <h2>Site operator</h2>
    <address>
      <strong>Block Consult GmbH</strong><br />
      c/o AbaFin Treuhand AG<br />
      Baarerstrasse 82<br />
      6302 Zug, Switzerland
    </address>
    <p>Registered in the Commercial Register of the Canton of Zug under CHE-324.960.381.</p>
    <p>For questions about Evenkit or to report a problem, contact <Contact />.</p>
    <h2>Source code and licensing</h2>
    <p>You can browse the catalog and inspect the <a href={projectUrl}>Evenkit source on GitHub</a> for free. The Evenkit packages are marked <code>UNLICENSED</code>. Contact us about permission to reuse or distribute the code.</p>
    <p>Third-party libraries and artwork retain their own licenses. See the credits for <a href={`${projectUrl}/blob/main/packages/ui/PROVENANCE.md`}>components</a> and <a href={`${projectUrl}/blob/main/packages/tokens/PROVENANCE.md`}>design tokens</a>.</p>
    <h2>Using the catalog</h2>
    <p>The previews demonstrate interface behavior with sample data. Test accessibility, security and compatibility in your own application before relying on an example in production.</p>
    <p>When you follow a link to GitHub or another external site, that site’s terms and privacy policy apply.</p>
  </>;
}

export default function PolicyContent({ page, onResetPreferences }: { page: Policy; onResetPreferences: () => void }) {
  return <div className="policy-layout home-container">
    <nav aria-label="Site information" className="policy-nav">
      {policies.map(({ id, title }) => {
        const Icon = icons[id];
        return <a key={id} href={`#${id}`} aria-current={page.id === id ? "page" : undefined}><Icon size="sm" />{title}</a>;
      })}
    </nav>
    <article className="policy-article">
      <h1>{page.title}<span aria-hidden="true">.</span></h1>
      {page.id === "privacy" ? <Privacy /> : page.id === "legal" ? <Legal /> : <Cookies onReset={onResetPreferences} />}
      <p className="policy-updated">Last updated <time dateTime="2026-12-26">26 December 2026</time></p>
    </article>
  </div>;
}
