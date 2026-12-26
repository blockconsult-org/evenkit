"use client";

import type { ReactNode } from "react";
import { LocaleDirectionProvider, PageHeader, SettingsLayout, Stack, TeamMembers, useComponentLabels, useLocaleDirection, type TeamMembersProps } from "@evenkit/ui";

export const defaultTeamAdministrationLabels = { members: "Members and invitations", roles: "Roles and capabilities", audit: "Audit history", description: "Manage the people and access settings for this team.", navigation: "Team settings" };
export type TeamAdministrationLabels = typeof defaultTeamAdministrationLabels;
declare module "@evenkit/ui" { interface KitMessageCatalog { teamAdministrationBlock: TeamAdministrationLabels } }

export interface TeamAdministrationProps {
  teamName: string;
  section: "members" | "roles" | "audit";
  onSectionChange: (section: "members" | "roles" | "audit") => void;
  members: TeamMembersProps;
  roles?: ReactNode;
  audit?: ReactNode;
  labels?: Partial<TeamAdministrationLabels>;
  dir?: "ltr" | "rtl" | "auto";
}

/** Copy this layout and connect each section to your application's routing. */
export function TeamAdministration({ teamName, section, onSectionChange, members, roles, audit, labels: overrides, dir }: TeamAdministrationProps) {
  const labels = useComponentLabels("teamAdministrationBlock", defaultTeamAdministrationLabels, overrides);
  const direction = useLocaleDirection();
  const items = [{ id: "members", label: labels.members }, ...(roles ? [{ id: "roles", label: labels.roles }] : []), ...(audit ? [{ id: "audit", label: labels.audit }] : [])];
  const active = items.some(item => item.id === section) ? section : "members";
  if (items.length === 1) return <LocaleDirectionProvider dir={dir}><TeamMembers {...(dir ? { dir } : {})} {...members} /></LocaleDirectionProvider>;
  return <LocaleDirectionProvider dir={dir}><Stack dir={dir ?? direction} gap="6">
    <PageHeader title={teamName} headingAs="h2" description={labels.description} />
    <SettingsLayout items={items} activeId={active} navigationLabel={labels.navigation} onNavigate={next => { if (next === "members" || next === "roles" || next === "audit") onSectionChange(next); }}>
      {active === "members" ? <TeamMembers {...members} /> : active === "roles" ? roles : audit}
    </SettingsLayout>
  </Stack></LocaleDirectionProvider>;
}
