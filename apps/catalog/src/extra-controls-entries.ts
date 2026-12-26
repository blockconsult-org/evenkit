import type { CatalogEntry } from "./catalog-types.js";

const styles = '"use client";\n\nimport "@evenkit/tokens/css";\nimport "@evenkit/ui/css";\n';

export const extraControlsEntries: readonly CatalogEntry[] = [
  {
    id: "otp-field", name: "OTP and PIN field", group: "Controls", inventoryIds: ["C10"],
    description: "Enter, paste, or autofill a code in one native field. Keep leading zeroes, edit any position, and recover from validation errors.",
    tags: ["otp", "pin", "verification", "code", "paste", "autofill", "C10"],
    source: "Original kit composition of native text input and field feedback",
    sourceUrl: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/text",
    usage: `${styles}import { Button, OtpField } from "@evenkit/ui";

export function VerifyCode({ onVerify }: { onVerify: (code: string) => void }) {
  return <form onSubmit={event => {
    event.preventDefault();
    onVerify(String(new FormData(event.currentTarget).get("code") ?? ""));
  }}>
    <OtpField label="Verification code" name="code" length={6} required
      hint="Enter the six-digit code from your email." />
    <Button type="submit">Verify code</Button>
    <Button type="reset" variant="outline">Clear code</Button>
  </form>;
}

// The host verifies the code, limits attempts and handles expiry.
// For controlled values, reset them in the host form's onReset callback.
`,
  },
  {
    id: "split-button", name: "Split button", group: "Controls", inventoryIds: ["B07"],
    description: "Keep the primary action beside a separately named menu. Both controls support keyboard use, loading, native forms and RTL layouts.",
    tags: ["split button", "actions", "menu", "dropdown", "primary", "B07"],
    source: "Original Button composition with Radix DropdownMenu",
    sourceUrl: "https://www.radix-ui.com/primitives/docs/components/dropdown-menu",
    usage: `${styles}import { DropdownMenuItem, SplitButton } from "@evenkit/ui";

export function SendActions({ sending, onSend, onSaveDraft, onSchedule }: {
  sending: boolean;
  onSend: () => void;
  onSaveDraft: () => void;
  onSchedule: () => void;
}) {
  return <SplitButton menuLabel="More delivery options" groupLabel="Delivery actions"
    loading={sending} onClick={onSend} menu={<>
      <DropdownMenuItem onSelect={onSaveDraft}>Save draft</DropdownMenuItem>
      <DropdownMenuItem onSelect={onSchedule}>Schedule delivery</DropdownMenuItem>
    </>}>Send update</SplitButton>;
}

// Loading keeps focus while preventing repeated actions and closing the menu.
// Use type="submit", name and value when the primary action submits a form.
`,
  },
];
