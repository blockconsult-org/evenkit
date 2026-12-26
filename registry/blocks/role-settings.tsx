"use client";

import { LocaleDirectionProvider, PageHeader, RoleCapabilityEditor, SelectField, Stack, useComponentLabels, useLocaleDirection, type RoleCapabilityEditorProps } from "@evenkit/ui";

export const defaultRoleSettingsLabels = { heading: "Roles and capabilities", description: "Review what each role allows in this application.", selector: "Role to edit", placeholder: "Choose a role", empty: "Select an available role to review its capabilities." };
export type RoleSettingsLabels = typeof defaultRoleSettingsLabels;
declare module "@evenkit/ui" { interface KitMessageCatalog { roleSettingsBlock: RoleSettingsLabels } }

export interface RoleSettingsProps extends Omit<RoleCapabilityEditorProps, "role"> {
  roles: readonly RoleCapabilityEditorProps["role"][];
  roleId: string;
  onRoleChange: (id: string) => void;
  /** Block chrome; inherited labels continue to customize RoleCapabilityEditor. */
  blockLabels?: Partial<RoleSettingsLabels>;
}

/** Role IDs, capability meanings and every authorization decision belong to the host. */
export function RoleSettings({ roles, roleId, onRoleChange, blockLabels, dir, ...editor }: RoleSettingsProps) {
  const labels = useComponentLabels("roleSettingsBlock", defaultRoleSettingsLabels, blockLabels);
  const direction = useLocaleDirection();
  const role = roles.find(item => item.id === roleId);
  return <LocaleDirectionProvider dir={dir}><Stack dir={dir ?? direction} gap="6">
    <PageHeader title={labels.heading} headingAs="h2" description={labels.description} actions={<SelectField label={labels.selector} value={role?.id ?? ""} placeholder={labels.placeholder} options={roles.map(item => ({ value: item.id, label: item.label }))} onValueChange={onRoleChange} />} />
    {role ? <RoleCapabilityEditor {...editor} role={role} /> : <p>{labels.empty}</p>}
  </Stack></LocaleDirectionProvider>;
}
