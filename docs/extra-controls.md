# Verification fields and split actions

`OtpField` covers C10. `SplitButton` covers B07. Both use the existing field, button, menu and token styles. Import `@evenkit/tokens/css` before `@evenkit/ui/css`.

## OTP and PIN input

`OtpField` renders one visible native text input. Its value remains a string, including leading zeroes. Native selection, arrow keys, deletion, form submission, labels and constraint validation all target that input. Decorative grouping marks are hidden from assistive technology and disappear while editing so they cannot obscure the caret.

```tsx
import { Button, OtpField } from "@evenkit/ui";

export function VerificationForm({ onVerify }: { onVerify: (code: string) => void }) {
  return <form onSubmit={event => {
    event.preventDefault();
    onVerify(String(new FormData(event.currentTarget).get("code") ?? ""));
  }}>
    <OtpField label="Verification code" name="code" required length={6}
      hint="Enter the six-digit code from your email." />
    <Button type="submit">Verify code</Button>
    <Button type="reset" variant="outline">Clear code</Button>
  </form>;
}
```

| Property | Contract |
| --- | --- |
| `length` | Integer from 1 through 12; defaults to 6. Native `pattern`, `minLength` and `maxLength` use it. |
| `codeType` | `numeric` accepts ASCII digits. `alphanumeric` also accepts ASCII letters in either case. Values retain their case. |
| `groupSize` | Decorative divider interval; defaults to 3. Use 0 to omit dividers. |
| `value`, `onValueChange` | Controlled string value and change callback. |
| `defaultValue` | Initial and reset value for uncontrolled use; defaults to an empty string. |
| `invalidMessage` | Replaces the length/type error shown after native invalid submission. |
| `error` | Host feedback, such as an expired code. Takes precedence over local validation feedback. |
| `name`, `form`, `required` | Ordinary native form ownership and validation. There is no second hidden value. |
| `disabled`, `readOnly` | Disabled controls do not submit. Read-only controls remain focusable, selectable and submittable. |

The default autocomplete hint is `one-time-code`; the numeric variant requests a numeric keyboard. These hints allow supported browsers and operating systems to offer code entry assistance. Actual SMS/mail autofill depends on that environment. The component does not read messages or request permissions.

Paste removes whitespace and hyphen separators before replacing the selected text. Other invalid characters remain editable and fail native validation; they are not silently discarded. Pasting respects the configured maximum length and preserves the surrounding unselected characters. A caller's `onPaste` can prevent the default behavior. Typed invalid drafts are also retained for correction.

Uncontrolled native reset restores `defaultValue` after reset dispatch, unless a form handler calls `preventDefault()`. It clears local validation feedback and does not call `onValueChange`. Controlled forms own their reset value in `onReset`. A host-supplied `error` remains until the host clears it. The forwarded ref points to the visible input.

The field follows surrounding label direction while the code itself stays left-to-right. Its spacing uses the shared type and space tokens. Long codes can scroll within their input when a container cannot display the whole value.

Applications own code verification, attempt limits, expiry, resend behavior and request recovery. Put pending and service errors beside the field using the existing feedback controls. The catalog's accepted-code message only demonstrates native form submission.

## Split button

`SplitButton` keeps a primary native button beside a separately named dropdown trigger. Both remain independent Tab stops. Use `menuLabel` to describe the alternate choices and `groupLabel` to name the pair where useful.

```tsx
import { DropdownMenuItem, SplitButton } from "@evenkit/ui";

export function DeliveryActions({ sending, send, saveDraft }: {
  sending: boolean;
  send: () => void;
  saveDraft: () => void;
}) {
  return <SplitButton menuLabel="More delivery options" groupLabel="Delivery actions"
    loading={sending} onClick={send}
    menu={<DropdownMenuItem onSelect={saveDraft}>Save draft</DropdownMenuItem>}>
    Send update
  </SplitButton>;
}
```

Primary `type`, `name`, `value`, `form`, events and the forwarded ref belong to the primary button. The menu trigger is always `type="button"` and never submits the form. Use the normal `DropdownMenuItem`, group, separator and submenu components for `menu` content. Radix provides arrow-key navigation, disabled-item skipping, dismissal and trigger focus recovery.

`loading` marks both controls `aria-disabled`, closes the menu, blocks repeated activation and shows a spinner without replacing the primary action's accessible name or dimensions. The controls remain focusable so an asynchronous update does not drop keyboard focus. `disabled` uses native disabled buttons; disabled ancestor fieldsets also close and block portalled menu items. Event capture guards cover activation in the same task as a native fieldset change. When a disabled trigger cannot receive dismissal focus, the group provides a programmatic fallback.

Use `open` and `onOpenChange` for controlled disclosure, or `defaultOpen` for uncontrolled use. Disabled/loading state takes precedence over a retained controlled open value. Hosts should normally accept dismissal requests; the catalog has a separate controlled example for testing that boundary. `menuContentProps` exposes positioning, portal container and event hooks. Capture handlers run only when the action is available; callers may prevent default focus restoration through `onCloseAutoFocus`.

`variant` and `size` apply to both buttons. `fullWidth` lets the primary label fill the available width while the menu target retains its size. `dir` governs layout and menu navigation. Long labels wrap. `className` styles the group; `primaryClassName` styles the main action. Existing radius variables support the kit's shape settings.

The application still owns request cancellation, success/error feedback and duplicate-request protection at its service boundary. A form submitted directly by application code must apply the same pending guard as any other submit path.

## Verification

`tests/browser/extra-controls.spec.ts` covers formatted paste, one native value, leading zeroes, middle editing, invalid feedback, cancelled/uncontrolled/controlled reset, read-only selection, separate Tab stops, menu dismissal, native submitter values, pending retry prevention, focus during loading, narrow RTL labels and inherited-fieldset activation races. Build the packages and catalog before running the journeys. Package integration, copied examples and browser outcomes are recorded by the parent expansion verification run; this guide does not assert unrun platform or autofill checks.
