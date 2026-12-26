import { useState } from "react";
import { AccountMenu, Breadcrumbs, Button, Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, LocaleProvider, Pagination, Spinner, ToastProvider, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, useToast, type LocaleMessages } from "@evenkit/ui";

const messages: LocaleMessages = {
  feedback: { loading: "Wird geladen" },
  dialog: { close: "Dialog schließen" },
  toast: { label: "Hinweis", viewportLabel: "Hinweise ({hotkey})", dismissLabel: "Hinweis schließen" },
  accountMenu: { trigger: name => `Konto von ${name}`, appearance: "Darstellung", light: "Hell", signOut: "Abmelden" },
  breadcrumbs: { label: "Brotkrumen" },
  pagination: { label: "Seitennavigation", previousLabel: "Vorherige Seite", nextLabel: "Nächste Seite", status: (page, count, locale) => `Seite ${new Intl.NumberFormat(locale).format(page)} von ${new Intl.NumberFormat(locale).format(count)}` },
};

function ToastExample() {
  const { toast } = useToast();
  return <Button variant="outline" onClick={() => toast({ title: "Localized toast message", duration: Infinity })}>Show localized toast</Button>;
}

export function LocalizedFeedbackPreview() {
  const [page, setPage] = useState(1234);
  const [appearance, setAppearance] = useState<"light" | "dark" | "system">("light");
  return <LocaleProvider locale="de-DE" dir="rtl" messages={messages}>
    <section className="forms-preview-stack forms-preview-secondary" aria-label="Localized feedback examples" dir="rtl" lang="de">
      <h3>Feedback and portals</h3>
      <p className="forms-preview-note">German defaults in a right-to-left scope. Component labels and direction can override the scope.</p>
      <div className="forms-preview-actions"><Spinner /><Spinner label="Local progress" /></div>
      <Breadcrumbs items={[{ id: "home", label: "Start" }, { id: "record", label: "Projekt" }]} />
      <Pagination page={page} pageCount={1235} onPageChange={setPage} compact />
      <div className="forms-preview-actions">
        <Dialog><DialogTrigger asChild><Button variant="outline">Open translated dialog</Button></DialogTrigger>
          <DialogContent><DialogTitle>Translated dialog</DialogTitle><DialogDescription>The close action uses the scoped dictionary.</DialogDescription></DialogContent>
        </Dialog>
        <Dialog><DialogTrigger asChild><Button variant="outline">Open local dialog</Button></DialogTrigger>
          <DialogContent dir="ltr" closeLabel="Close this panel"><DialogTitle>Local dialog</DialogTitle><DialogDescription>This dialog uses its own direction and close label.</DialogDescription>
            <TooltipProvider delayDuration={0}><Tooltip><TooltipTrigger asChild><Button variant="ghost">Local dialog help</Button></TooltipTrigger><TooltipContent>Local direction also reaches this tooltip.</TooltipContent></Tooltip></TooltipProvider>
          </DialogContent>
        </Dialog>
        <DropdownMenu dir="ltr"><DropdownMenuTrigger asChild><Button variant="outline">Explicit LTR menu</Button></DropdownMenuTrigger>
          <DropdownMenuContent><DropdownMenuItem>First destination</DropdownMenuItem><DropdownMenuItem>Second destination</DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>
        <AccountMenu name="Maya" links={[]} appearance={{ value: appearance, onValueChange: setAppearance }} onSignOut={() => undefined} labels={{ signOut: "Session beenden" }} />
        <ToastProvider><ToastExample /></ToastProvider>
      </div>
    </section>
  </LocaleProvider>;
}
