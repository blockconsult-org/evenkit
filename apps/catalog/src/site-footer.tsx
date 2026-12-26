import { ArrowUpIcon } from "@evenkit/ui";
import type { ColorMode } from "@evenkit/tokens";
import { SiteBrand } from "./site-navigation";
import "./site-footer.css";

export const projectUrl = "https://github.com/blockconsult-org/evenkit";
const companyUrl = "https://www.blockconsult.org";

export function SiteFooter({ mode, home = false }: { mode: ColorMode; home?: boolean }) {
  const github = <a className="site-github" href={projectUrl}>GitHub</a>;

  return <footer className={home ? "site-footer home-container" : "site-footer site-footer-catalog"}>
    {home && <div className="home-footer">
      <SiteBrand />
      <span>v{__EVENKIT_VERSION__}</span>
      <nav aria-label="Footer navigation">
        <a href="#tokens">Design tokens</a>
        <a href="#themes">Themes</a>
        <a href="/llms.txt">llms.txt</a>
        {github}
      </nav>
      <a className="home-back" href="#home">Back to top <ArrowUpIcon size="sm" /></a>
    </div>}
    <div className="site-provider">
      <div className="site-attribution">
        <a href={`${companyUrl}/`}>
          <img src={mode === "dark" ? "/blockconsult-logo.png" : "/blockconsult-logo-light.png"}
            width={400} height={71} loading="lazy" alt="Block Consult" />
        </a>
        <p>A service provided for free by <strong>Block Consult GmbH</strong>.</p>
      </div>
      <nav aria-label="Project and legal links">
        {!home && github}
        <a href={`${companyUrl}/privacy`}>Privacy policy</a>
        <a href={`${companyUrl}/cookie-policy`}>Cookie policy</a>
        <a href={`${companyUrl}/legal`}>Legal notice</a>
      </nav>
    </div>
  </footer>;
}
