"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "./button.js";
import { ActionMessage, Badge } from "./feedback.js";
import { FormattedTimestamp } from "./formatting.js";
import { MailIcon } from "./icons.js";
import { LocaleDirectionProvider, useComponentLabels, useLocale, useLocaleDirection } from "./localization.js";
import type { TeamActionContext, TeamActionResult } from "./team-admin-types.js";
import { useTeamAction } from "./use-team-action.js";

export const defaultInvitationAcceptanceLabels = {
  readyTitle: "Accept invitation", readyMessage: "Review the team and account before joining.",
  signedOutTitle: "Sign in to accept", signedOutMessage: "Sign in with the account this invitation was sent to.",
  accountMismatchTitle: "Use the invited account", accountMismatchMessage: "The signed-in account cannot accept this invitation. Switch accounts to continue.",
  expiredTitle: "Invitation expired", expiredMessage: "This invitation can no longer be accepted. Ask the team for a new invitation.",
  revokedTitle: "Invitation revoked", revokedMessage: "The team withdrew this invitation. Contact the team if you still need access.",
  alreadyAcceptedTitle: "Invitation already accepted", alreadyAcceptedMessage: "This invitation has already been used. Continue using the account that joined the team.",
  contextChanged: "Invitation details changed. Review them before continuing.", acceptedTitle: "Invitation accepted", acceptedMessage: "You have joined the team.",
  stoppedWaiting: "Stopped waiting for acceptance. Reload the invitation to check whether you joined before trying again.",
  badge: "Team invitation", team: "Team", invitedAccount: "Invited account", role: "Role", signedInAs: "Signed in as", expires: "Expires",
  unavailable: "Acceptance unavailable", joinedHeading: "You joined the team", deniedHeading: "Acceptance denied", staleHeading: "Invitation changed", failedHeading: "Could not accept invitation", accepted: "Invitation accepted.",
  retry: "Retry acceptance", accept: "Accept invitation", stopWaiting: "Stop waiting", signIn: "Sign in", switchAccount: "Switch account",
  requestReplacement: "Request new invitation", continue: "Continue to team", reload: "Reload invitation", accepting: "Accepting invitation…",
};
export type InvitationAcceptanceLabels = typeof defaultInvitationAcceptanceLabels;
declare module "./localization.js" { interface KitMessageCatalog { invitationAcceptance: InvitationAcceptanceLabels } }

export type InvitationAcceptanceStatus = "ready" | "signed-out" | "account-mismatch" | "expired" | "revoked" | "already-accepted";
export interface AcceptanceInvitation {
  id: string;
  revision: string;
  teamName: string;
  email: string;
  roleLabel?: string;
  expiresAt?: string;
  /** The application verifies identity, validity and membership before supplying this state. */
  status: InvitationAcceptanceStatus;
}
export interface InvitationAcceptanceProps {
  /** Include the team, authenticated principal and policy revision. Never include a secret token. */
  contextKey: string;
  invitation: AcceptanceInvitation;
  currentAccountLabel?: string;
  timeZone: string;
  locale?: string;
  labels?: Partial<InvitationAcceptanceLabels>;
  dir?: "ltr" | "rtl" | "auto";
  deniedReason?: string;
  onAccept: (invitationId: string, context: TeamActionContext & { revision: string }) => Promise<TeamActionResult>;
  onSignIn?: () => void;
  onSwitchAccount?: () => void;
  onRequestReplacement?: () => void;
  onContinue?: () => void;
  /** Fetch fresh invitation and account state, then change revision/contextKey. */
  onReload?: () => void;
}

/** Identity checks, token handling and joining the team belong to the application. */
export function InvitationAcceptance(props: InvitationAcceptanceProps) {
  const scope = JSON.stringify([props.contextKey, props.invitation, props.currentAccountLabel, props.deniedReason]);
  const [seen, setSeen] = useState({ scope, changed: false });
  if (seen.scope !== scope) setSeen({ scope, changed: true });
  return <LocaleDirectionProvider dir={props.dir}><AcceptancePanel key={scope} {...props} scope={scope} contextChanged={seen.changed} /></LocaleDirectionProvider>;
}

function AcceptancePanel({ invitation, contextKey, currentAccountLabel, timeZone, locale: suppliedLocale, deniedReason, onAccept, onSignIn, onSwitchAccount, onRequestReplacement, onContinue, onReload, scope, contextChanged, labels: overrides, dir }: InvitationAcceptanceProps & { scope: string; contextChanged: boolean }) {
  const labels = useComponentLabels("invitationAcceptance", defaultInvitationAcceptanceLabels, overrides);
  const direction = useLocaleDirection();
  const localeConfig = useLocale();
  const locale = suppliedLocale ?? localeConfig.locale;
  const invitationMessages: Record<InvitationAcceptanceStatus, { title: string; message: string }> = {
    ready: { title: labels.readyTitle, message: labels.readyMessage },
    "signed-out": { title: labels.signedOutTitle, message: labels.signedOutMessage },
    "account-mismatch": { title: labels.accountMismatchTitle, message: labels.accountMismatchMessage },
    expired: { title: labels.expiredTitle, message: labels.expiredMessage },
    revoked: { title: labels.revokedTitle, message: labels.revokedMessage },
    "already-accepted": { title: labels.alreadyAcceptedTitle, message: labels.alreadyAcceptedMessage },
  };
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const accept = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const cancelHasFocus = useRef(false);
  const setCancel = useCallback((node: HTMLButtonElement | null) => {
    if (!node) cancelHasFocus.current = Boolean(cancel.current && cancel.current === cancel.current.ownerDocument.activeElement);
    cancel.current = node;
  }, []);
  const action = useTeamAction(scope);
  const [uncertain, setUncertain] = useState(false);
  const [note, setNote] = useState<"contextChanged" | "stoppedWaiting" | null>(contextChanged ? "contextChanged" : null);
  const previousPending = useRef(false);
  const success = action.result?.status === "success";
  const stale = action.result?.status === "stale" || uncertain;
  const denied = Boolean(deniedReason) || action.result?.status === "denied";
  const canAccept = invitation.status === "ready" && !denied && !stale && !success;
  const message = success ? { title: labels.acceptedTitle, message: labels.acceptedMessage } : invitationMessages[invitation.status];

  useLayoutEffect(() => { if (contextChanged) heading.current?.focus(); }, [contextChanged]);
  useLayoutEffect(() => {
    if (action.pending) cancel.current?.focus();
    else if (previousPending.current && cancelHasFocus.current) {
      cancelHasFocus.current = false;
      if (canAccept) accept.current?.focus(); else heading.current?.focus();
    }
    previousPending.current = action.pending;
  }, [action.pending, canAccept]);

  async function join() {
    if (!canAccept || action.pending) return;
    setNote(null);
    await action.run(context => onAccept(invitation.id, { ...context, contextKey, revision: invitation.revision }));
  }
  function stopWaiting() {
    action.cancel();
    setUncertain(true);
    setNote("stoppedWaiting");
  }

  return <section dir={dir ?? direction} className="pk-invitation-acceptance" aria-labelledby={headingId}>
    <header className="pk-invitation-heading">
      <div className="pk-invitation-identity"><span className="pk-invitation-mark" aria-hidden="true"><MailIcon size="lg" animation="static" /></span><Badge tone={success || invitation.status === "already-accepted" ? "success" : invitation.status === "ready" ? "accent" : "warning"}>{labels.badge}</Badge></div>
      <h2 id={headingId} ref={heading} tabIndex={-1}>{message.title}</h2>
      <p>{message.message}</p>
    </header>
    <dl className="pk-invitation-details">
      <div><dt>{labels.team}</dt><dd>{invitation.teamName}</dd></div>
      <div><dt>{labels.invitedAccount}</dt><dd><bdi>{invitation.email}</bdi></dd></div>
      {invitation.roleLabel ? <div><dt>{labels.role}</dt><dd>{invitation.roleLabel}</dd></div> : null}
      {currentAccountLabel ? <div><dt>{labels.signedInAs}</dt><dd><bdi>{currentAccountLabel}</bdi></dd></div> : null}
      {invitation.expiresAt ? <div><dt>{labels.expires}</dt><dd><FormattedTimestamp value={invitation.expiresAt} options={{ timeZone, locale, dateStyle: "medium", timeStyle: "short" }} /></dd></div> : null}
    </dl>
    {deniedReason ? <ActionMessage tone="warning" heading={labels.unavailable}>{deniedReason}</ActionMessage> : null}
    {action.result ? <ActionMessage tone={success ? "success" : action.result.status === "error" ? "error" : "warning"} heading={success ? labels.joinedHeading : action.result.status === "denied" ? labels.deniedHeading : action.result.status === "stale" ? labels.staleHeading : labels.failedHeading}>{action.result.message ?? labels.accepted}</ActionMessage> : null}
    {note ? <ActionMessage tone={uncertain ? "warning" : "info"}>{labels[note]}</ActionMessage> : null}
    <footer className="pk-invitation-footer"><div className="pk-invitation-actions">
      {canAccept ? <Button ref={accept} loading={action.pending} onClick={() => { void join(); }}>{action.result?.status === "error" ? labels.retry : labels.accept}</Button> : null}
      {action.pending ? <Button ref={setCancel} variant="outline" onClick={stopWaiting}>{labels.stopWaiting}</Button> : null}
      {invitation.status === "signed-out" && onSignIn ? <Button onClick={onSignIn}>{labels.signIn}</Button> : null}
      {invitation.status === "account-mismatch" && onSwitchAccount ? <Button onClick={onSwitchAccount}>{labels.switchAccount}</Button> : null}
      {(invitation.status === "expired" || invitation.status === "revoked") && onRequestReplacement ? <Button variant="outline" onClick={onRequestReplacement}>{labels.requestReplacement}</Button> : null}
      {(success || invitation.status === "already-accepted") && onContinue ? <Button onClick={onContinue}>{labels.continue}</Button> : null}
      {(stale || denied) && onReload ? <Button variant="outline" onClick={onReload}>{labels.reload}</Button> : null}
    </div>
    {action.pending ? <p className="pk-invitation-note" role="status">{labels.accepting}</p> : null}
    </footer>
  </section>;
}
