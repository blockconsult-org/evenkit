import { useId, useState, type Ref } from "react";
import { ArrowUpIcon, Button, CheckIcon, CopyIcon, IconButton } from "@evenkit/ui";

export function CodeExample({ code, sectionRef, onBack }: { code: string; sectionRef: Ref<HTMLElement>; onBack: () => void }) {
  const [notice, setNotice] = useState("");
  const [expanded, setExpanded] = useState(false);
  const codeId = useId();
  const lineCount = code.split("\n").length;

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setNotice("Code copied.");
    } catch {
      setNotice("Copy is unavailable. Select the code to copy it.");
    }
  }

  return (
    <section ref={sectionRef} id="catalog-usage" className="catalog-code" tabIndex={-1} aria-label="Usage example" data-expanded={expanded || undefined}>
      <div className="catalog-code-header">
        <span>Usage <small>React · TypeScript</small></span>
        <div className="catalog-code-actions">
          {lineCount > 16 && <Button size="sm" variant="ghost" aria-expanded={expanded} aria-controls={codeId} onClick={() => setExpanded(value => !value)}>{expanded ? "Collapse example" : "Expand example"}</Button>}
          <IconButton label="Copy code" onClick={() => void copy()}>{notice === "Code copied." ? <CheckIcon size="sm" /> : <CopyIcon size="sm" />}</IconButton>
          <IconButton label="Back to preview" onClick={onBack}><ArrowUpIcon size="sm" /></IconButton>
        </div>
      </div>
      <pre id={codeId} tabIndex={0} aria-label="Usage code"><code>{code}</code></pre>
      <p className="catalog-copy-notice" role="status">{notice}</p>
    </section>
  );
}
