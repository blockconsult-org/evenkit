import { useState } from "react";
import { Button, DocumentEditor, DocumentWorkspace, FolderPicker, LocaleProvider, TreeView, type LocaleMessages, type TreeNode, type WorkspaceDocument } from "@evenkit/ui";

const german: LocaleMessages = {
  documentEditor: {
    saving: "Wird gespeichert…", saved: "Gespeichert", unsaved: "Ungespeicherte Änderungen", notSaved: "Nicht gespeichert", save: "Speichern", retrySave: "Speichern wiederholen", saveFailed: "Das Dokument konnte nicht gespeichert werden.",
    source: "Markdown-Quelle", link: "Verknüpfung", addLink: "Verknüpfung hinzufügen", linkAddress: "Linkadresse", insertLink: "Link einfügen", invalidLink: "Gültige Linkadresse eingeben.",
    featureName: issue => ({ images: "Bilder", html: "HTML", "reference-links": "Referenzlinks", "link-titles": "Linktitel", "extended-markdown": "erweitertes Markdown" })[issue],
    unsupportedFeatures: features => `Markdown-Modus verwenden für: ${features.join(", ")}.`, characterCount: count => <>{count} Zeichen</>,
    responseError: operation => operation === "save" ? "Die Speicherantwort enthält keinen Markdown-Text." : "Die Ladeantwort enthält keinen Markdown-Text.",
    discardTitle: "Änderungen verwerfen?", keepEditing: "Weiter bearbeiten", discardChanges: "Änderungen verwerfen",
  },
  treeView: { label: "Dokumente", loading: "Wird geladen…", loadFailed: "Der Ordner konnte nicht geladen werden.", retry: name => `${name} erneut laden`, loaded: (name, _count, formatted) => `${name}: ${formatted} Einträge geladen.`, expand: name => `${name} öffnen`, collapse: name => `${name} schließen`, emptyFolder: "Leerer Ordner" },
  folderPicker: { choose: "Ordner wählen", title: "Zielordner wählen", description: "Wählen Sie einen Zielordner.", cancel: "Abbrechen", useFolder: "Ordner verwenden" },
  documentWorkspace: { title: "Dokumentbereich", navigation: "Dokumentnavigation", loading: "Dokument wird geladen…", unavailable: "Dokument nicht verfügbar", invalidLoadResponse: "Die Ladeantwort enthält keinen Markdown-Text.", retry: "Dokument erneut laden", leaveTitle: "Dokument verlassen?", keepEditing: "Weiter bearbeiten", leave: "Dokument verlassen" },
};
const lazyNodes: readonly TreeNode[] = [{ id: "lazy", label: "Host folder", kind: "folder" }];
const loadedNodes: readonly TreeNode[] = [{ id: "loaded", label: "Host loaded document", kind: "document" }, { id: "nested", label: "Host nested folder", kind: "folder", children: [] }];
const documents: readonly TreeNode[] = [{ id: "first", label: "Host first document", kind: "document" }, { id: "second", label: "Host second document", kind: "document" }];
function wait(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const abort = () => { clearTimeout(timer); reject(new DOMException("Cancelled", "AbortError")); };
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, 800);
    if (signal.aborted) abort(); else signal.addEventListener("abort", abort, { once: true });
  });
}

export function LocalizedDocumentsPreview() {
  const [translated, setTranslated] = useState(true);
  const [localDirection, setLocalDirection] = useState(false);
  const [failSave, setFailSave] = useState(true), [failFolder, setFailFolder] = useState(true);
  const [invalidLoad, setInvalidLoad] = useState(true), [invalidSave, setInvalidSave] = useState(true);
  const [folder, setFolder] = useState<TreeNode | null>(null);
  const direction = localDirection ? { dir: "ltr" as const } : {};
  const loadChildren = async (_node: TreeNode, { signal }: { signal: AbortSignal }) => { await wait(signal); if (failFolder) return Promise.reject(); return loadedNodes; };
  return <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized document examples">
    <h3>Documents and folders</h3>
    <p className="forms-preview-note">Switch language while loading, saving or correcting an error. Host document names and text remain unchanged.</p>
    <div className="forms-preview-actions">
      <Button variant="outline" onClick={() => setTranslated(!translated)}>{translated ? "Use English document labels" : "Use German document labels"}</Button>
      <Button variant="outline" onClick={() => setLocalDirection(!localDirection)}>{localDirection ? "Use inherited document direction" : "Use local LTR document direction"}</Button>
      <Button variant="outline" onClick={() => setFailSave(!failSave)}>{failSave ? "Allow document save" : "Reject document save"}</Button>
      <Button variant="outline" onClick={() => setFailFolder(!failFolder)}>{failFolder ? "Allow folder load" : "Reject folder load"}</Button>
      <Button variant="outline" onClick={() => setInvalidLoad(!invalidLoad)}>{invalidLoad ? "Use valid document loads" : "Use malformed document loads"}</Button>
      <Button variant="outline" onClick={() => setInvalidSave(!invalidSave)}>{invalidSave ? "Use valid document saves" : "Use malformed document saves"}</Button>
    </div>
    <LocaleProvider locale={translated ? "de-DE" : "en-US"} dir="rtl" messages={translated ? german : {}}>
      <DocumentEditor documentId="localized-editor" title="Host localized editor" initialValue="![Host diagram](host.png)" autosaveDelay={60_000} {...direction}
        onSave={async (_markdown, { signal }) => { await wait(signal); if (failSave) throw new Error("   "); }} />
      <TreeView nodes={lazyNodes} scopeKey="localized-tree" label="Host folders" loadChildren={loadChildren} onSelect={() => {}} {...direction} />
      <FolderPicker nodes={lazyNodes} scopeKey="localized-picker" value={folder} onChange={setFolder} loadChildren={loadChildren} {...direction} />
      <DocumentWorkspace nodes={documents} scopeKey="localized-workspace" title="Host localized workspace" {...direction}
        loadDocument={async (_node, { signal }) => { await wait(signal); return invalidLoad ? {} as WorkspaceDocument : { markdown: "Host saved Markdown." }; }}
        onSaveDocument={async (_node, markdown, { signal }) => { await wait(signal); return invalidSave ? {} as WorkspaceDocument : { markdown }; }} />
    </LocaleProvider>
    <section dir="rtl" aria-label="Native inherited folders"><TreeView nodes={[
      { id: "native", label: "Native host folder", kind: "folder", children: [{ id: "native-document", label: "Native host document", kind: "document" }] },
      { id: "native-load", label: "Native loading folder", kind: "folder" },
    ]} scopeKey="native-tree" label="Native host folders" loadChildren={async () => { throw new Error("   "); }} onSelect={() => {}} /></section>
  </section>;
}
