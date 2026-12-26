import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Spinner } from "@evenkit/ui";
import { Homepage, SiteLayout } from "./homepage";
import { policies } from "./site-info";
import { SiteFooter } from "./site-footer";
import { SiteBrand } from "./site-navigation";
import { useCatalogPreferences } from "./use-catalog-preferences";

const Catalog = lazy(() => import("./catalog").then(module => ({ default: module.Catalog })));
const PolicyContent = lazy(() => import("./policy-content"));

function LoadingCatalog() {
  return <main className="catalog-loading" aria-label="Component catalog">
    <SiteBrand />
    <div role="status"><Spinner size="sm" aria-hidden="true" />Loading catalog…</div>
  </main>;
}

export function App() {
  const [hash, setHash] = useState(() => window.location.hash);
  const preferences = useCatalogPreferences();
  const policy = policies.find(page => hash === `#${page.id}`);
  const isHome = !hash || hash === "#home" || hash.startsWith("#home-");
  const previousHome = useRef(isHome);
  const navigated = useRef(false);

  useEffect(() => {
    const change = () => { navigated.current = true; setHash(window.location.hash); };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);

  useEffect(() => {
    if (policy) {
      document.title = `${policy.title} · Evenkit`;
      if (navigated.current) document.getElementById(policy.id)?.focus({ preventScroll: true });
    } else if (isHome) document.title = "Evenkit · React components, themes and layouts";
    if (isHome && hash.startsWith("#home-")) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    } else if (policy || previousHome.current !== isHome) {
      window.scrollTo(0, 0);
    }
    previousHome.current = isHome;
  }, [hash, isHome, policy]);

  if (policy) return <SiteLayout page={policy.id} {...preferences}>
    <Suspense fallback={<Spinner label="Loading site information" />}>
      <PolicyContent page={policy} onResetPreferences={preferences.onResetPreferences} />
    </Suspense>
  </SiteLayout>;

  return isHome ? <Homepage {...preferences} /> : (
    <Suspense fallback={<LoadingCatalog />}>
      <Catalog {...preferences} />
      <SiteFooter mode={preferences.mode} />
    </Suspense>
  );
}
