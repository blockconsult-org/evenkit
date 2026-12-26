"use client";

import { CircleHelpIcon, Container, EmptyState, InfoIcon, LocaleDirectionProvider, SettingsIcon, ShieldIcon, TriangleAlertIcon, useComponentLabels, useLocaleDirection, type EmptyStateTitleTag } from "@evenkit/ui";
import type { ReactNode } from "react";

export type RecoveryKind = "not-found" | "unavailable" | "denied" | "offline" | "maintenance";
export interface RecoveryPageLabels {
  notFoundTitle: string; notFoundDescription: string; unavailableTitle: string; unavailableDescription: string;
  deniedTitle: string; deniedDescription: string; offlineTitle: string; offlineDescription: string; maintenanceTitle: string; maintenanceDescription: string;
}
declare module "@evenkit/ui" { interface KitMessageCatalog { recoveryPage: RecoveryPageLabels } }
const defaultLabels: RecoveryPageLabels = {
  notFoundTitle: "Page not found", notFoundDescription: "This page may have moved, or the address may be incomplete. Return to a page you know.",
  unavailableTitle: "This page is unavailable", unavailableDescription: "The request could not be completed. Try again, or return to your workspace.",
  deniedTitle: "Access is restricted", deniedDescription: "Your account does not have access to this page. Contact your workspace administrator if you need access.",
  offlineTitle: "You are offline", offlineDescription: "Reconnect to load the latest information. Any draft retained by your application remains available there.",
  maintenanceTitle: "Maintenance in progress", maintenanceDescription: "This service is temporarily unavailable. Check its status or return later.",
};
export interface RecoveryPageProps {
  kind: RecoveryKind;
  action: ReactNode;
  secondaryAction?: ReactNode;
  title?: string;
  description?: string;
  headingAs?: EmptyStateTitleTag;
  labels?: Partial<RecoveryPageLabels>;
  dir?: "ltr" | "rtl" | "auto";
}
const content: Record<RecoveryKind, { title: keyof RecoveryPageLabels; description: keyof RecoveryPageLabels; icon: ReactNode }> = {
  "not-found": { title: "notFoundTitle", description: "notFoundDescription", icon: <CircleHelpIcon size="lg" /> },
  unavailable: { title: "unavailableTitle", description: "unavailableDescription", icon: <TriangleAlertIcon size="lg" /> },
  denied: { title: "deniedTitle", description: "deniedDescription", icon: <ShieldIcon size="lg" /> },
  offline: { title: "offlineTitle", description: "offlineDescription", icon: <InfoIcon size="lg" /> },
  maintenance: { title: "maintenanceTitle", description: "maintenanceDescription", icon: <SettingsIcon size="lg" /> },
};
/** Editable presentation block. The application decides which state applies. */
export function RecoveryPage({ kind, action, secondaryAction, title, description, headingAs = "h1", labels: overrides, dir: suppliedDir }: RecoveryPageProps) {
  const labels = useComponentLabels("recoveryPage", defaultLabels, overrides);
  const inheritedDir = useLocaleDirection();
  const dir = suppliedDir ?? inheritedDir;
  return <LocaleDirectionProvider dir={dir}><section dir={dir} className="pk-recovery-page" data-kind={kind}><Container width="form"><EmptyState title={title ?? labels[content[kind].title]} description={description ?? labels[content[kind].description]} titleAs={headingAs} icon={content[kind].icon} action={action} secondaryAction={secondaryAction} /></Container></section></LocaleDirectionProvider>;
}
