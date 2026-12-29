# Student experience review

Today and the Full Menu remain the primary entry points. The service panel keeps the timing, next meal, and reminder together. Diary and Saved support repeat use. Plate building and profiles remain secondary actions.

| Priority | Finding | Proposed follow-up |
| --- | --- | --- |
| P0 | Students still need a current dining schedule accepted on the device. The bundled October menu is an archive. | Establish a campus process for reviewing monthly data and sharing the validated public menu file, including closures and one-off service changes. |
| P1 | Students need to verify serving times and dietary restrictions quickly during real use. | Test the menu and calendar import on physical iPhones and Android devices. Review with campus staff before presenting dietary labels as ingredient-level guidance. |
| P1 | Quick logging records one portion. Repeated taps can create separate entries, and profile backup is a secondary action. | Observe whether students prefer undo after logging or a short confirmation, then choose one. |
| P2 | Today, Menu, and Saved overlap when a student is looking for one dish. | Test a saved-dishes filter in the Full Menu as an alternative entry point before changing the navigation. |

Calendar reminders use an [iCalendar event](https://www.rfc-editor.org/rfc/rfc5545.html) with a display alarm. Students download and import the event themselves. Its date and time come from the accepted schedule, exported in UTC. Later menu edits do not update previously imported calendar events.

Foreground timers can refresh the in-app countdown, including after visibility changes and resume. [System notification support](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API) varies by browser and needs permission. The prototype uses the foreground status display and a user-initiated calendar export. Background web push is deferred.

Private backup exports contain profile data, saved dish IDs, notes, and meal history. Treat the file as private. Import validates the format and previews counts before merging. The local profile and entries with matching IDs take precedence. Daily menu sharing uses public menu data only.
