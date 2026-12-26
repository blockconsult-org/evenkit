import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Spinner } from "@evenkit/ui";
import { Homepage } from "./homepage";
import { SiteFooter } from "./site-footer";
import { SiteBrand } from "./site-navigation";
import { useCatalogPreferences } from "./use-catalog-preferences";

const Catalog = lazy(() => import("./catalog").then(module => ({ default: module.Catalog })));

function LoadingCatalog() {
  return <main className="catalog-loading" aria-label="Component catalog">
    <SiteBrand />
    <div role="status"><Spinner size="sm" aria-hidden="true" />Loading catalog…</div>
  </main>;
}

export function App() {
  const [hash, setHash] = useState(() => window.location.hash);
  const preferences = useCatalogPreferences();
  const isHome = !hash || hash === "#home" || hash.startsWith("#home-");
  const previousHome = useRef(isHome);

  useEffect(() => {
    const change = () => setHash(window.location.hash);
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);

  useEffect(() => {
    if (isHome) document.title = "Evenkit · React components, themes and layouts";
    if (isHome && hash.startsWith("#home-")) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    } else if (previousHome.current !== isHome) {
      window.scrollTo(0, 0);
    }
    previousHome.current = isHome;
  }, [hash, isHome]);

  return isHome ? <Homepage {...preferences} /> : (
    <Suspense fallback={<LoadingCatalog />}>
      <Catalog {...preferences} />
      <SiteFooter mode={preferences.mode} />
    </Suspense>
  );
}
