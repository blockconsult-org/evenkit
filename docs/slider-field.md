# Sliders and ranges

`SliderField` edits one number. `RangeSliderField` edits a lower and upper bound. Both include keyboard-operable handles and visible numeric inputs, so dragging is optional. The catalog example is `/#slider-field`.

## Values and constraints

Use `value` with `onValueChange` for controlled state, or `defaultValue` for local state. Single values default to `min`; ranges default to `[min, max]`. Bounds default to 0 and 100, and `step` defaults to 1. Values must be finite safe numbers on the grid starting at `min`. The interval from `min` to `max` must contain a positive whole number of steps. Invalid props throw a `RangeError` rather than silently changing the supplied value.

Range values are ordered tuples. Handles retain their lower/upper identity and cannot cross. `minStepsBetweenValues` sets the required gap in whole steps; it defaults to zero, allowing equal bounds. For example, a gap of two steps with `step={5}` requires a distance of 10. Numeric inputs enforce the same bounds and step origin as the handles.

`onValueChange` receives valid edits from either interaction. `onValueCommitted` receives completed handle interactions and valid numeric blur/Enter commits. It can run for an unchanged numeric value; applications should compare values before starting a remote write. Hosts own persistence, pending/error feedback, and cancellation of requests.

## Keyboard, locale and direction

Arrow keys change one step. Home and End move to the available endpoint, including the other range bound and required gap. Page Up/Page Down and Shift+Arrow change `largeStep`, which defaults to ten steps. A custom `largeStep` must be a positive multiple of `step`.

The explicit `locale` prop controls numeric editing and display; otherwise the field inherits `LocaleProvider.locale`, with `en-US` when no locale scope exists. Incomplete text and invalid values stay editable. Blur or native submission shows the error. Escape restores the current valid value. Invalid drafts do not move the handles or trigger a value callback. Changing the resolved locale restores the current valid slider value and clears unfinished numeric drafts; this differs from NumberField's retained draft-locale behavior.

Set `dir="rtl"` for right-to-left layouts and reversed horizontal arrow behavior, or configure it on `LocaleProvider`. Explicit field direction wins. With neither configured, the wrapper leaves DOM direction inherited; the locale provider's formatting fallback does not write `dir="ltr"` over a native RTL host. The stable direction scope also reaches Base UI's keyboard context. Vertical sliders are not part of these field APIs.

The `sliderField` provider namespace supplies names and validation feedback. Use `labels.value`, `labels.lower` and `labels.upper` to name numeric alternatives and distinguish range handles. The parent field label also names the group, preserving context when several sliders appear together.

Use `labels.invalidIssue(issue, locale)` to translate structured `NumberIssue` diagnostics without parsing English text. Its explicit instance value wins, followed by the legacy instance `labels.invalid(message)`, then the provider's issue formatter and default diagnostics. `labels.empty` and `labels.incomplete` retain their existing roles. Blank validation messages fall back to nonempty diagnostics so native submission cannot become valid accidentally. `formatValue` changes the summary and slider value text, such as adding a unit; numeric editing still uses the locale's plain number format.

## Forms and availability

Set `name` for a single field or `names={["minimum", "maximum"]}` for a range. Each named value appears once in `FormData` as a canonical decimal string. The numeric fields and slider handles are otherwise unnamed. Invalid drafts serialize as an empty string and block native submission. Applications that bypass native validation must check validity before consuming `FormData`.

A slider always has a value, so it has no separate `required` prop. Clearing a numeric draft is invalid until it is restored or replaced. `form` associates the handles, numeric inputs and submitted values with an external form.

Native reset restores uncontrolled defaults and clears drafts/errors. A cancelled reset preserves them. Controlled hosts own their reset values, usually in `onReset`; a host that retains its value keeps that value after reset. Reset does not emit `onValueChange`.

`disabled` and a disabled ancestor fieldset prevent edits and omit named values from submission. `readOnly` keeps the handles and numeric values focusable and selectable while rejecting pointer and keyboard changes. Switching to read-only restores the last valid value and clears any incomplete draft, so the form submits that value. A host-provided `error` describes a failed operation or other application validation and is associated with the controls; it does not replace native validation rules.

## Implementation and verification

The fields compose the installed `@base-ui/react/slider` primitive and its direction provider. Base UI owns pointer tracking, keyboard movement, thumb collision and range inputs. Evenkit maps decimal values to integer step indexes for the primitive, so floating-point subtraction cannot reject a valid minimum gap. Exposed values, accessible value attributes and numeric fields retain the original units. The step count must be a safe integer. Evenkit also supplies token-based presentation, numeric alternatives, shared decimal parsing, labels and native reset behavior. No additional runtime dependency is needed.

Focused browser checks cover decimal values and form reset, incomplete/off-step numeric drafts, range endpoint constraints, RTL keys, and read-only/disabled behavior. Physical touch and screen-reader verification remains part of the full expansion verification plan.
