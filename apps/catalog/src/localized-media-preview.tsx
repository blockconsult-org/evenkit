import { useCallback, useState } from "react";
import { Button, Checkbox, FileInput, FileLightbox, FileRow, LocaleProvider, UploadQueue, useDocumentLibrary, useUploadQueue, type DocumentLibraryLoad, type LocaleMessages, type MediaFile } from "@evenkit/ui";

const german: LocaleMessages = {
  documentRequest: { invalidIds: "Dokumente benötigen eindeutige IDs." },
  filePreview: { expired: "Vorschau abgelaufen", refresh: "Vorschau erneuern", refreshFile: name => `Vorschau für ${name} erneuern`, region: name => `Vorschau von ${name}`, text: name => `Inhalt von ${name}`, fileType: () => "Textdatei" },
  fileLightbox: { close: "Dateivorschau schließen", description: "Vorschau und Download." },
  fileInput: { choose: "Dateien auswählen", rejected: (name, code) => `${name}: ${code === "type" ? "Dateityp nicht erlaubt." : code === "size" ? "Datei zu groß." : "Zu viele Dateien."}` },
  fileRow: {
    state: state => ({ ready: "Bereit", queued: "Wartend", uploading: "Wird hochgeladen", complete: "Abgeschlossen", error: "Fehlgeschlagen", cancelled: "Abgebrochen" })[state],
    retry: name => `${name} erneut versuchen`, remove: name => `${name} entfernen`, cancel: name => `${name} abbrechen`,
  },
  uploadQueue: {
    failed: "Die Datei konnte nicht hochgeladen werden.", empty: "Wählen Sie Dateien aus.",
    summary: ({ complete, total, failed }) => `${complete} von ${total} abgeschlossen; ${failed} fehlgeschlagen.`,
    duplicate: name => `${name} ist bereits vorhanden.`,
  },
};

function InvalidDocuments() {
  const [requests, setRequests] = useState(0);
  const load = useCallback<DocumentLibraryLoad>(async () => {
    setRequests(value => value + 1);
    return { data: [{ id: "duplicate", kind: "folder", name: "First folder" }, { id: "duplicate", kind: "folder", name: "Second folder" }], total: 2 };
  }, []);
  const result = useDocumentLibrary({ scopeKey: "localized-invalid-documents", query: { folderId: null, kind: "all", pageIndex: 0, pageSize: 6, search: "", sort: null }, load });
  return <div data-testid="localized-document-response"><output aria-label="Document requests">{requests}</output>{result.error ? <p role="alert">{result.error}</p> : null}</div>;
}

export function LocalizedMediaPreview() {
  const [translated, setTranslated] = useState(false);
  const [cancelReset, setCancelReset] = useState(true);
  const [resets, setResets] = useState(0);
  const [pickerStatus, setPickerStatus] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [file, setFile] = useState<MediaFile>({ id: "localized-preview", name: "Notes.txt", mimeType: "text/plain", preview: { status: "expired", message: "Host access notice." } });
  const queue = useUploadQueue({ upload: async file => {
    if (file.name.startsWith("host")) throw new Error("Storage quota reached.");
    throw undefined;
  } });
  return <section className="forms-preview-stack" aria-label="Localized files example">
    <div className="forms-preview-actions"><Button variant="outline" aria-pressed={translated} onClick={() => setTranslated(value => !value)}>Translate file controls</Button></div>
    <LocaleProvider locale={translated ? "de-DE" : "en-US"} dir="ltr" messages={translated ? german : {}}>
      <form data-testid="localized-file-form" className="forms-preview-stack" onReset={event => { setResets(value => value + 1); if (cancelReset) event.preventDefault(); }}>
        <FileInput label="Review files" name="review" accept=".txt" maxBytes={1024} onFilesSelected={() => setPickerStatus("Files selected.")} onPickerCancel={() => setPickerStatus(`Picker cancelled after reset ${resets}.`)} />
        <Checkbox label="Keep files on reset" checked={cancelReset} onCheckedChange={value => setCancelReset(value === true)} />
        <Button type="reset" variant="outline">Reset review files</Button>
        <output>{pickerStatus}</output><output aria-label="File reset attempts">{resets}</output>
      </form>
      <UploadQueue queue={queue} label="Example uploads" showPreviews={false} dir="rtl" />
      <ul aria-label="Explicit file formatting"><FileRow name="Metrics.csv" state="uploading" progress={25} sizeBytes={1536} locale="ar" /></ul>
      <Button variant="outline" onClick={event => { event.currentTarget.focus(); setPreviewOpen(true); }}>Preview translated file</Button>
      <FileLightbox file={file} open={previewOpen} onOpenChange={setPreviewOpen} dir="rtl" labels={{ dismiss: "Return to files" }}
        onRefresh={() => setFile(current => ({ ...current, preview: { status: "ready", text: "<script>host content stays text</script>" } }))} />
      <InvalidDocuments />
    </LocaleProvider>
  </section>;
}
