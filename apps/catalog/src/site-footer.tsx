import { ArrowUpIcon } from "@evenkit/ui";
import type { ColorMode } from "@evenkit/tokens";
import { SiteBrand } from "./site-navigation";
import { companyUrl, policies, projectUrl } from "./site-info";
import "./site-footer.css";

export function SiteFooter({ mode, topHref }: { mode: ColorMode; topHref?: string }) {
  const github = <a className="site-github" href={projectUrl}>GitHub</a>;

  return <footer className={topHref ? "site-footer home-container" : "site-footer site-footer-catalog"}>
    {topHref && <div className="home-footer">
      <SiteBrand />
      <span>v{__EVENKIT_VERSION__}</span>
      <nav aria-label="Footer navigation">
        <a href="#tokens">Design tokens</a>
        <a href="#themes">Themes</a>
        <a href="/llms.txt">llms.txt</a>
        {github}
      </nav>
      <a className="home-back" href={topHref}>Back to top <ArrowUpIcon size="sm" /></a>
    </div>}
    <div className="site-provider">
      <div className="site-attribution">
        <a href={companyUrl}>
          <img src={mode === "dark" ? "/blockconsult-logo.png" : "/blockconsult-logo-light.png"}
            width={400} height={71} loading="lazy" alt="Block Consult" />
        </a>
        <p>A service provided for free by <strong>Block Consult GmbH</strong>.</p>
      </div>
      <nav aria-label="Project and legal links">
        {!topHref && github}
        {policies.map(({ id, title }) => <a href={`#${id}`} key={id}>{title}</a>)}
      </nav>
    </div>
  </footer>;
}
