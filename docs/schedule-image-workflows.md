# Scheduling and image editing

The catalog routes `#scheduler` and `#image-editor` contain complete examples, including a failed-save control so recovery can be exercised.

## Scheduler

`Scheduler` accepts controlled `events` and an async `onChange(change, { signal })` callback. Persist the change and publish the new events before resolving. Reject with an `Error` to keep the editor and show a retryable message. Omit the callback for a read-only schedule. Change `contextKey` when switching accounts or workspaces; this aborts the old request and closes its editor. An abort signal cannot undo a mutation already committed on a server. The host must reconcile server state and enforce authorization, concurrency, and resource-level conflicts.

`SchedulerEvent.start` and `.end` are offset-bearing ISO timestamps. `timeZone` is an IANA zone used for recurrence and editing. The display timezone only changes presentation. `resolveSchedulerTime` rejects local times missing during a clock change and requires an earlier/later choice for repeated times. The editor exposes that choice. `schedulerWallTime` converts an instant back to local date and time without using the browser's timezone.

Recurrence supports daily or weekly schedules with 2–52 occurrences. Local start and end times remain fixed across offset changes. Later ambiguous occurrences choose the earlier instant. A series containing a nonexistent local time is rejected; change its time or create separate events. Recurring events are deliberately finite, and the component does not parse arbitrary RRULE strings.

The editor distinguishes one occurrence from the entire series. `applySchedulerChange` is a pure reference adapter: cancellation adds an exception; editing one occurrence excludes the original and creates an event linked by `seriesId`. Moving the series preserves excluded occurrence positions; individually edited occurrences keep their chosen times. Cancelling the entire series also removes those replacements. Changes to an event already replaced in the controlled list are rejected by the UI. Persist equivalent checks atomically in a backend. The local conflict check treats adjacent endpoints as nonoverlapping and scans all occurrences. `allowConflicts` permits intentional overlaps; backend checks remain authoritative.

Day, week, month, and 30-day agenda views share the same event editor. Weeks start on Monday. Small containers use a vertical list so bookings remain readable. Date and event controls are keyboard reachable. The catalog stores its sample schedule in local storage; the component itself has no storage or networking policy.

## Image editor

`ImageEditor` accepts a `Blob`, image URL, or local file. Supported raster types are PNG, JPEG, WebP, GIF, and AVIF; animated sources export a single decoded frame. Local inputs default to a 20 MiB byte limit. Decoded images default to a 40-million-pixel limit. Remote servers must permit anonymous CORS access; remote byte limits should be enforced by the host's fetch/upload service. The component releases its object URLs when the source changes or it unmounts.

The preview supports pointer and touch dragging. Labeled native sliders expose the same crop position and zoom to keyboard users. Rotation uses quarter turns. Aspect-ratio presets, reset, and output dimensions remain visible alongside the preview. Avatar mode rounds the preview; exported pixels remain rectangular for use with an application's avatar mask.

`imageCropGeometry` describes the crop in rotated source pixels. `drawImageCrop` paints directly into a bounded canvas, and `exportImageCrop` returns `{ blob, width, height }`. Output never enlarges source pixels. Width, height, minimum dimensions, and total-pixel limits are validated. The default export is PNG; JPEG and WebP are optional when supported by the browser. The encoder reports unsupported formats instead of silently accepting a PNG fallback.

`onExport(result, { signal })` supplies the upload integration. Pass `result.blob` to an upload adapter or wrap it in `new File([result.blob], "avatar.png", { type: result.blob.type })`. The example displays the saved result and a download. Callback failures preserve the crop for retry. Changing the source or `contextKey` aborts pending work and ignores stale completion; the host should also honor the signal before publishing a saved image.

## Verification

Unit tests cover daylight-saving gaps and overlaps, recurrence across offset changes, conflict boundaries, occurrence cancellation/replacement, and crop rotation, zoom, pixel caps, and minimum dimensions. Browser journeys cover failed booking saves, conflicts, persisted results, occurrence cancellation, keyboard crop positioning, exported pixel values, upload retry, and downloading the result.
