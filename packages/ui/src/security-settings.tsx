"use client";

import { useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Button } from "./button.js";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./dialog.js";
import { TextField } from "./field.js";
import { Badge, Spinner } from "./feedback.js";
import { CircleAlertIcon, CircleCheckIcon, KeyRoundIcon, PlusIcon, ShieldIcon, UserIcon } from "./icons.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection, useLocaleFormatters } from "./localization.js";
import { CopyAction } from "./selection-controls.js";
import { useTeamAction } from "./use-team-action.js";
import type { TeamActionContext } from "./team-admin-types.js";

export const defaultSecuritySettingsLabels = {
  confirmInput: (value: string) => `Type ${value} to confirm`, processing: "Processing request…", cancel: "Cancel",
  label: "Security settings", deletionRequested: "Account deletion requested", deletionCompleted: "The account deletion request completed.",
  title: "Security and integrations", description: (account: string) => `Manage access to ${account}.`,
  sessions: "Active sessions", sessionsDescription: "Review the devices signed in to your account.", noSessions: "No active sessions.", noSessionsDescription: "Signed-in devices will appear here.",
  currentDevice: "Current device", location: "Location", lastActive: "Last active", revokeName: (name: string) => `Revoke ${name}`, revoke: "Revoke", session: "Session",
  revokeSessionTitle: "Revoke session?", currentSessionDescription: "This is your current session. Revoking it will sign you out.", sessionDescription: (device: string) => `This will sign ${device} out of your account.`,
  revokeSession: "Revoke session", sessionRevoked: "Session revoked.", keys: "API keys", keysDescription: "Give services and automations access to your account.",
  noKeys: "No API keys.", noKeysDescription: "Create a key when you connect a service. You can revoke it here at any time.", created: "Created", lastUsed: "Last used", notUsed: "Not used yet", key: "API key",
  revokeKeyTitle: "Revoke API key?", revokeKeyDescription: (name: string) => `Applications using ${name} will lose access. This cannot be undone.`, revokeKey: "Revoke key", keyRevoked: "API key revoked.",
  applications: "Connected applications", applicationsDescription: "Control which applications can access your account.", noApplications: "No applications available.", noApplicationsDescription: "Available integrations will appear here.",
  connected: "Connected", reconnectRequired: "Reconnect required", notConnected: "Not connected", reconnectHint: "Reconnect to restore access.",
  reconnectName: (name: string) => `Reconnect ${name}`, connectName: (name: string) => `Connect ${name}`, reconnect: "Reconnect", connect: "Connect", application: "Application",
  reconnectTitle: (name: string) => `Reconnect ${name}?`, connectTitle: (name: string) => `Connect ${name}?`, authorizeDescription: "Continue to the application's authorization flow.", continue: "Continue",
  disconnectName: (name: string) => `Disconnect ${name}`, disconnect: "Disconnect", disconnectTitle: (name: string) => `Disconnect ${name}?`, disconnectDescription: "The application will lose access to your account.",
  disconnectApplication: "Disconnect application", disconnected: (name: string) => `${name} disconnected.`,
  deleteAccount: "Delete account", deleteDescription: "Request permanent deletion of this account.", deleteReview: (account: ReactNode): ReactNode => <>Review what happens to {account} before deleting the account.</>,
  account: "Account", deleteTitle: "Delete account?", deletionDescription: "Your account and its data will be deleted. This action cannot be undone.", confirmDelete: "Permanently delete account",
};
export type SecuritySettingsLabels = typeof defaultSecuritySettingsLabels;
export const defaultApiKeyCreationLabels = {
  invalidResponse: "The service did not return a key. Refresh the key list before trying again.", create: "Create API key", reveal: "Copy your API key",
  revealDescription: "This key is shown once. Save it before closing this dialog.", description: "Give the key a name that describes where you will use it.",
  created: "Created", key: "API key", copy: "Copy API key", done: "Done, hide key", name: "Key name", pending: "Creating API key…", cancel: "Cancel", submit: "Create key",
};
export type ApiKeyCreationLabels = typeof defaultApiKeyCreationLabels;
declare module "./localization.js" {
  interface KitMessageCatalog { securitySettings: SecuritySettingsLabels; apiKeyCreation: ApiKeyCreationLabels }
}

export type SecurityActionContext = TeamActionContext;
export interface ActiveSession {
  id: string;
  device: string;
  location?: string;
  lastActive: string;
  current?: boolean;
  revision?: string;
}
/** Metadata only. Never pass a secret into this list. */
export interface ApiKeyMetadata {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsed?: string;
  revision?: string;
}
export interface ConnectedApplication {
  id: string;
  name: string;
  description: string;
  status: "connected" | "expired" | "disconnected";
  account?: string;
  revision?: string;
}
export type ConnectedApplicationAction = "connect" | "reconnect" | "disconnect";
export interface CreatedApiKey {
  id: string;
  /** Returned once by the host, kept only until the reveal dialog closes. */
  secret: string;
}
export interface SecuritySettingsProps {
  /** Include account and authorization revision. Changing this clears secret reveals and aborts work. */
  contextKey: string;
  accountName: string;
  sessions: readonly ActiveSession[];
  apiKeys: readonly ApiKeyMetadata[];
  applications: readonly ConnectedApplication[];
  onRevokeSession: (id: string, context: SecurityActionContext) => Promise<void>;
  onCreateApiKey: (name: string, context: SecurityActionContext) => Promise<CreatedApiKey>;
  onRevokeApiKey: (id: string, context: SecurityActionContext) => Promise<void>;
  onApplicationAction: (id: string, action: ConnectedApplicationAction, context: SecurityActionContext) => Promise<void>;
  onDeleteAccount: (context: SecurityActionContext) => Promise<void>;
  /** The host can provide its retention and deletion details. */
  deletionDescription?: ReactNode;
  disabled?: boolean;
  labels?: Partial<SecuritySettingsLabels>;
  apiKeyLabels?: Partial<ApiKeyCreationLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

function ConfirmSecurityAction({ contextKey, trigger, shortTrigger, title, description, subject, subjectLabel, confirmLabel, confirmation, onConfirm, fallbackFocusRef, destructive = true, disabled = false, labels }: {
  contextKey: string; trigger: string; title: string; description: ReactNode;
  confirmLabel: string; confirmation?: string; onConfirm: (context: SecurityActionContext) => Promise<void>;
  destructive?: boolean; disabled?: boolean; shortTrigger?: string; fallbackFocusRef: RefObject<HTMLElement | null>;
  subject: string; subjectLabel: string;
  labels: SecuritySettingsLabels;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const action = useTeamAction(contextKey);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const error = action.result && action.result.status !== "success" ? action.result.message : undefined;
  function close() { action.cancel(); setTyped(""); setOpen(false); }
  async function confirm() {
    if (disabled || (confirmation !== undefined && (!confirmation.trim() || typed !== confirmation))) return;
    const result = await action.run(async context => { await onConfirm(context); return { status: "success" }; });
    if (result?.status === "success") close();
  }
  return <Dialog open={open} onOpenChange={next => { action.reset(); setTyped(""); setOpen(next); }}>
    <DialogTrigger asChild><Button ref={triggerRef} className="pk-security-trigger" data-critical={confirmation !== undefined || undefined} variant={confirmation !== undefined || !destructive ? "outline" : "ghost"} size="sm" disabled={disabled} aria-label={trigger}>{shortTrigger ?? trigger}</Button></DialogTrigger>
    <DialogContent className="pk-security-dialog" size="sm" onCloseAutoFocus={event => { if (!triggerRef.current?.isConnected) { event.preventDefault(); fallbackFocusRef.current?.focus(); } }}><form className="pk-security-confirm-form" onSubmit={event => { event.preventDefault(); void confirm(); }}>
      <span className="pk-security-dialog-icon" data-destructive={destructive || undefined} aria-hidden="true">{destructive ? <CircleAlertIcon /> : <ShieldIcon />}</span>
      <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
      <div className="pk-security-confirm-target"><span>{subjectLabel}</span><strong>{subject}</strong></div>
      {confirmation !== undefined && <TextField label={labels.confirmInput(confirmation)} autoComplete="off" value={typed} required disabled={action.pending} onChange={event => setTyped(event.target.value)} />}
      {error && <p role="alert">{error}</p>}
      {action.pending && <p className="pk-security-pending" role="status"><Spinner size="sm" aria-hidden="true" />{labels.processing}</p>}
      <DialogFooter><Button variant="outline" onClick={close}>{labels.cancel}</Button><Button variant={destructive ? "destructive" : "primary"} type="submit" loading={action.pending} disabled={disabled || (confirmation !== undefined && (!confirmation.trim() || typed !== confirmation))}>{confirmLabel}</Button></DialogFooter>
    </form></DialogContent>
  </Dialog>;
}

export interface ApiKeyCreationProps {
  contextKey: string;
  onCreate: SecuritySettingsProps["onCreateApiKey"];
  disabled?: boolean;
  labels?: Partial<ApiKeyCreationLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

/** A separate keyed session prevents a previous account's secret from rendering during a context change. */
export function ApiKeyCreation(props: ApiKeyCreationProps) {
  return <LocaleDirectionProvider dir={props.dir}><ApiKeyCreationSession key={`${props.contextKey}:${!!props.disabled}`} {...props} /></LocaleDirectionProvider>;
}
function ApiKeyCreationSession({ contextKey, onCreate, disabled = false, labels: overrides }: ApiKeyCreationProps) {
  const labels = useComponentLabels("apiKeyCreation", defaultApiKeyCreationLabels, overrides);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [revealed, setRevealed] = useState<CreatedApiKey | null>(null);
  const [invalidResponse, setInvalidResponse] = useState(false);
  const action = useTeamAction(contextKey);
  function close() { action.cancel(); setRevealed(null); setInvalidResponse(false); setName(""); setOpen(false); }
  async function create() {
    if (disabled || !name.trim() || revealed) return;
    setInvalidResponse(false);
    const response: { key?: CreatedApiKey; invalid?: boolean } = {};
    const result = await action.run(async context => {
      const created = await onCreate(name.trim(), context);
      if (!created.id || !created.secret) { response.invalid = true; return { status: "error", message: "" }; }
      response.key = created;
      return { status: "success" };
    });
    if (result) setInvalidResponse(!!response.invalid);
    if (result?.status === "success" && response.key) setRevealed(response.key);
  }
  return <Dialog open={open} onOpenChange={next => { if (!next) close(); else { action.reset(); setOpen(true); } }}>
    <DialogTrigger asChild><Button size="sm" startIcon={<PlusIcon size="sm" />} disabled={disabled}>{labels.create}</Button></DialogTrigger>
    <DialogContent className="pk-security-dialog" size="sm"><span className="pk-security-dialog-icon" aria-hidden="true"><KeyRoundIcon /></span><DialogHeader><DialogTitle>{revealed ? labels.reveal : labels.create}</DialogTitle><DialogDescription>{revealed ? labels.revealDescription : labels.description}</DialogDescription></DialogHeader>
      {revealed ? <div className="pk-security-reveal">
        <div className="pk-security-reveal-name"><strong>{name.trim()}</strong><Badge size="sm" tone="success" icon={<CircleCheckIcon size="sm" />}>{labels.created}</Badge></div>
        <TextField label={labels.key} value={revealed.secret} readOnly autoFocus autoComplete="off" spellCheck={false} />
        <DialogFooter><CopyAction text={revealed.secret}>{labels.copy}</CopyAction><Button onClick={close}>{labels.done}</Button></DialogFooter>
      </div> : <form className="pk-security-confirm-form" onSubmit={event => { event.preventDefault(); void create(); }}>
        <TextField label={labels.name} value={name} maxLength={100} required disabled={action.pending} onChange={event => setName(event.target.value)} />
        {action.result && action.result.status !== "success" && <p role="alert">{invalidResponse ? labels.invalidResponse : action.result.message}</p>}
        {action.pending && <p className="pk-security-pending" role="status"><Spinner size="sm" aria-hidden="true" />{labels.pending}</p>}
        <DialogFooter><Button variant="outline" onClick={close}>{labels.cancel}</Button><Button type="submit" loading={action.pending} disabled={!name.trim() || disabled}>{labels.submit}</Button></DialogFooter>
      </form>}
    </DialogContent>
  </Dialog>;
}

export function SecuritySettings(props: SecuritySettingsProps) {
  return <LocaleDirectionProvider dir={props.dir}><SecuritySettingsSession key={`${props.contextKey}:${!!props.disabled}`} {...props} /></LocaleDirectionProvider>;
}

function SecuritySettingsSession({ contextKey, accountName, sessions, apiKeys, applications, onRevokeSession, onCreateApiKey, onRevokeApiKey, onApplicationAction, onDeleteAccount, deletionDescription, disabled = false, labels: overrides, apiKeyLabels, dir }: SecuritySettingsProps) {
  const labels = useComponentLabels("securitySettings", defaultSecuritySettingsLabels, overrides);
  const direction = useLocaleDirection();
  const { locale } = useLocale();
  const { formatNumber } = useLocaleFormatters();
  const titleId = useId();
  const [deleted, setDeleted] = useState(false);
  const [notice, setNotice] = useState<{ kind: "sessionRevoked" | "keyRevoked" } | { kind: "disconnected"; name: string } | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  if (deleted) return <section dir={dir ?? direction} ref={rootRef} tabIndex={-1} className="pk-security-settings pk-security-complete" aria-label={labels.label}><span className="pk-security-dialog-icon" aria-hidden="true"><CircleCheckIcon /></span><h3>{labels.deletionRequested}</h3><p role="status">{labels.deletionCompleted}</p></section>;
  return <section dir={dir ?? direction} ref={rootRef} tabIndex={-1} className="pk-security-settings" aria-labelledby={titleId}>
    <header className="pk-security-header"><span className="pk-security-header-icon" aria-hidden="true"><ShieldIcon /></span><div><h3 id={titleId}>{labels.title}</h3><p>{labels.description(accountName)}</p></div></header>
    <section className="pk-security-section" aria-label={labels.sessions}><header className="pk-security-section-intro"><h4>{labels.sessions} <span className="pk-security-count">{formatNumber(sessions.length)}</span></h4><p>{labels.sessionsDescription}</p></header>
      <div className="pk-security-section-body">{sessions.length === 0 ? <div className="pk-security-empty"><ShieldIcon aria-hidden="true" /><div><strong>{labels.noSessions}</strong><p>{labels.noSessionsDescription}</p></div></div> : <ul>{sessions.map(session => <li key={`${session.id}:${session.revision ?? ""}`} className="pk-security-row" data-current={session.current || undefined}>
        <span className="pk-security-identity-icon" aria-hidden="true"><UserIcon size="sm" /></span><div className="pk-security-row-details"><div className="pk-security-row-heading"><strong>{session.device}</strong>{session.current && <Badge size="sm" tone="success" dot>{labels.currentDevice}</Badge>}</div><dl className="pk-security-metadata">{session.location && <div><dt>{labels.location}</dt><dd>{session.location}</dd></div>}<div><dt>{labels.lastActive}</dt><dd>{session.lastActive}</dd></div></dl></div>
        <ConfirmSecurityAction labels={labels} fallbackFocusRef={rootRef} contextKey={`${contextKey}:session:${session.id}:${session.revision ?? ""}`} trigger={labels.revokeName(session.device)} shortTrigger={labels.revoke} subjectLabel={labels.session} subject={session.device} title={labels.revokeSessionTitle} description={session.current ? labels.currentSessionDescription : labels.sessionDescription(session.device)} confirmLabel={labels.revokeSession} disabled={disabled} onConfirm={async context => { await onRevokeSession(session.id, context); if (!context.signal.aborted) setNotice({ kind: "sessionRevoked" }); }} />
      </li>)}</ul>}</div>
    </section>
    <section className="pk-security-section" aria-label={labels.keys}><header className="pk-security-section-intro"><h4>{labels.keys} <span className="pk-security-count">{formatNumber(apiKeys.length)}</span></h4><p>{labels.keysDescription}</p><ApiKeyCreation {...(apiKeyLabels ? { labels: apiKeyLabels } : {})} contextKey={contextKey} onCreate={onCreateApiKey} disabled={disabled} /></header>
      <div className="pk-security-section-body">{apiKeys.length === 0 ? <div className="pk-security-empty"><KeyRoundIcon aria-hidden="true" /><div><strong>{labels.noKeys}</strong><p>{labels.noKeysDescription}</p></div></div> : <ul>{apiKeys.map(key => <li key={`${key.id}:${key.revision ?? ""}`} className="pk-security-row" data-kind="key">
        <span className="pk-security-identity-icon" aria-hidden="true"><KeyRoundIcon size="sm" /></span><div className="pk-security-row-details"><div className="pk-security-row-heading"><strong>{key.name}</strong><code>{key.prefix}…</code></div><dl className="pk-security-metadata"><div><dt>{labels.created}</dt><dd>{key.createdAt}</dd></div><div><dt>{labels.lastUsed}</dt><dd>{key.lastUsed ?? labels.notUsed}</dd></div></dl></div>
        <ConfirmSecurityAction labels={labels} fallbackFocusRef={rootRef} contextKey={`${contextKey}:key:${key.id}:${key.revision ?? ""}`} trigger={labels.revokeName(key.name)} shortTrigger={labels.revoke} subjectLabel={labels.key} subject={key.name} title={labels.revokeKeyTitle} description={labels.revokeKeyDescription(key.name)} confirmLabel={labels.revokeKey} disabled={disabled} onConfirm={async context => { await onRevokeApiKey(key.id, context); if (!context.signal.aborted) setNotice({ kind: "keyRevoked" }); }} />
      </li>)}</ul>}</div>
    </section>
    <section className="pk-security-section" aria-label={labels.applications}><header className="pk-security-section-intro"><h4>{labels.applications} <span className="pk-security-count">{formatNumber(applications.length)}</span></h4><p>{labels.applicationsDescription}</p></header>
      <div className="pk-security-section-body">{applications.length === 0 ? <div className="pk-security-empty"><ShieldIcon aria-hidden="true" /><div><strong>{labels.noApplications}</strong><p>{labels.noApplicationsDescription}</p></div></div> : <ul>{applications.map(app => <li key={`${app.id}:${app.revision ?? ""}:${app.status}`} className="pk-security-row" data-kind="application" data-connection={app.status}>
        <span className="pk-security-identity-icon" aria-hidden="true">{app.name.slice(0, 1).toLocaleUpperCase(locale)}</span><div className="pk-security-row-details"><div className="pk-security-row-heading"><strong>{app.name}</strong><Badge size="sm" dot tone={app.status === "connected" ? "success" : app.status === "expired" ? "warning" : "neutral"}>{app.status === "connected" ? labels.connected : app.status === "expired" ? labels.reconnectRequired : labels.notConnected}</Badge></div><p>{app.description}</p>{app.account && <span className="pk-security-account">{app.account}</span>}{app.status === "expired" && <p className="pk-security-connection-note">{labels.reconnectHint}</p>}</div>
        <div className="pk-security-actions">
          {app.status !== "connected" && <ConfirmSecurityAction labels={labels} fallbackFocusRef={rootRef} contextKey={`${contextKey}:app:${app.id}:${app.revision ?? ""}:${app.status}`} trigger={app.status === "expired" ? labels.reconnectName(app.name) : labels.connectName(app.name)} shortTrigger={app.status === "expired" ? labels.reconnect : labels.connect} subjectLabel={labels.application} subject={app.name} title={app.status === "expired" ? labels.reconnectTitle(app.name) : labels.connectTitle(app.name)} description={labels.authorizeDescription} confirmLabel={labels.continue} destructive={false} disabled={disabled} onConfirm={context => onApplicationAction(app.id, app.status === "expired" ? "reconnect" : "connect", context)} />}
          {app.status !== "disconnected" && <ConfirmSecurityAction labels={labels} fallbackFocusRef={rootRef} contextKey={`${contextKey}:disconnect:${app.id}:${app.revision ?? ""}`} trigger={labels.disconnectName(app.name)} shortTrigger={labels.disconnect} subjectLabel={labels.application} subject={app.name} title={labels.disconnectTitle(app.name)} description={labels.disconnectDescription} confirmLabel={labels.disconnectApplication} disabled={disabled} onConfirm={async context => { await onApplicationAction(app.id, "disconnect", context); if (!context.signal.aborted) setNotice({ kind: "disconnected", name: app.name }); }} />}
        </div>
      </li>)}</ul>}</div>
    </section>
    <section className="pk-security-section pk-security-danger" aria-label={labels.deleteAccount}><header className="pk-security-section-intro"><h4>{labels.deleteAccount}</h4><p>{labels.deleteDescription}</p></header><div className="pk-security-section-body"><div className="pk-security-delete-detail"><CircleAlertIcon aria-hidden="true" /><p>{labels.deleteReview(<strong>{accountName}</strong>)}</p></div>
      <ConfirmSecurityAction labels={labels} fallbackFocusRef={rootRef} contextKey={`${contextKey}:delete`} trigger={labels.deleteAccount} subjectLabel={labels.account} subject={accountName} title={labels.deleteTitle} description={deletionDescription ?? labels.deletionDescription} confirmLabel={labels.confirmDelete} confirmation={accountName} disabled={disabled} onConfirm={async context => { await onDeleteAccount(context); if (!context.signal.aborted) setDeleted(true); }} />
      </div>
    </section>
    <p className="pk-security-notice" role="status">{notice?.kind === "disconnected" ? labels.disconnected(notice.name) : notice ? labels[notice.kind] : null}</p>
  </section>;
}
