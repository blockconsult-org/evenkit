# Form state and validation

The [complete profile example](../apps/catalog/src/form-integration-example.tsx)
uses React Hook Form 7.92.0, its Zod resolver 7.0.7, and Zod 4.6.7. These are
application dependencies. `@evenkit/ui` does not import React Hook Form or its
resolver. Install them only in applications that use this integration:

```sh
npm install react-hook-form@7.92.0 @hookform/resolvers@7.0.7 zod@4.6.7
```

The choice fits the existing contracts: `TextField` forwards a native input ref
and accepts registration handlers; `Controller` connects `SelectField` and
`Checkbox` through their value callbacks. React Hook Form owns values, touched
fields, dirty state, validation and submission. Zod checks submitted values and
unknown server responses. The [registration guide](https://react-hook-form.com/docs/useform/register)
and [Controller contract](https://react-hook-form.com/docs/usecontroller/controller)
describe these two integration paths.

## Values and repeatable contacts

`useForm` receives complete default values, including controlled choices.
`useFieldArray` owns the array mutations. Each contact also has a stable domain
`contactId`; `RepeatableFieldGroup` uses that ID for row identity and focus.
Append and remove update the form array directly. They do not replace live form
values with the field array's initial snapshots. The schema rejects duplicate
IDs, including in a server response.

Use `register` on native text inputs and `Controller` for value-based controls.
Avoid double registration. Do not enable `shouldUnregister` on these repeated
fields: reorder/remount behavior can otherwise remove values. The
[field-array documentation](https://react-hook-form.com/docs/usefieldarray)
explains that lifecycle constraint.

## Validation, saving and recovery

Fields validate after touch and revalidate after editing. Invalid submission
focuses the first registered invalid input. The error summary links to the same
visible controls. A server field error targets the display name; transport and
malformed-response errors appear at the form level and preserve the draft.
Delayed server errors focus their field only while focus still belongs to the
form.

The submit guard runs before the form library enters validation. This prevents
reentrant submissions from changing its pending state. Inputs remain read-only
or disabled during a save; Cancel save stays available and aborts the attempt.
The cancellation wrapper also ignores a transport that does not honor its
signal. Key the form by record ID to discard a previous record's draft and
invalidate its pending save when switching records.

Replace `saveDemoProfile` with an authenticated request. Validate again on the
server, enforce ownership, and return either `{ status: "saved", values }` or
`{ status: "invalid", message }`. Browser validation does not authorize writes.
This example does not persist data; the durable workspace example supplies the
separate server integration.

## Reset and copied consumers

An accepted response becomes the next default-value baseline. Reset changes
returns fields, choices, array rows, errors and dirty state to that baseline.
The native reset handler prevents the browser reset and passes explicit baseline
values to React Hook Form's `reset`, avoiding recursive native reset events.
See the [reset API](https://react-hook-form.com/docs/useform/reset).

The catalog includes connection-failure, server-validation and malformed-response
scenarios. Browser checks cover array identity, validation focus, cancellation,
retry and the saved reset baseline. Independent packed Vite and Next consumers
compile and run the same complete example. Run
`node scripts/generate-form-example.mjs` after changing its source; copied-example
verification rejects stale catalog or fixture copies.
