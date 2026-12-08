# AttendMe professor portal

From the repository root, run this standalone preview command:

```powershell
python -m http.server 8080 --bind 127.0.0.1 --directory frontend/public
```

Open [the local professor portal](http://127.0.0.1:8080/html/). The Express application also serves the portal at `/html/`. Open it over HTTP on localhost or over HTTPS so browser cryptography and JavaScript modules are available. The standalone preview stores its demo data in the current browser.

Sign in, create a class, and create a session. Open the student display from the Live view. In the same browser profile, use **Open demo check-in** to obtain a sample student reference. Use **Quick search** in the class navigation bar to find the reference. End the session and download its CSV from History. The live display loads QRCode.js from a CDN and offers a check-in link if QRCode.js cannot load.

## Class and session controls

**Edit class** updates the class name, course code, term, and sections. Renaming a section in the demo also updates its demo sessions. Use **Edit session** to correct a session name. Upcoming sessions also support changes to the section and timing.

Overview shows the current and next upcoming sessions. **Search by session ID** filters the lists in Upcoming and History. In the Express-served portal, **History → Load saved sessions** also retrieves the course’s PostgreSQL sessions. The same search field filters the saved results.

## Section roster

Open the portal through Express with PostgreSQL running. Choose a class, select a three-digit section such as `001`, then open **Roster**. Use **Add student** for a single entry, **Remove** to remove an enrollment, or **Import roster** to add several students. The standalone HTTP preview has no roster API.

The importer accepts CSV files with these columns:

```csv
UK_ID,linkblue_id,first_name,last_name
912345678,aall222,Al,Allerson
```

Imports match students by UK ID. Existing student details are updated and new enrollments are added to the selected section. PostgreSQL keys rosters by course code and section. Renaming the local demo class or its section affects the demo data only.

## Demo sign-in

With `mode` set to `"override"` in `js/auth-config.js`, sign in using the email and password in that file. Set `mode` to `"standard"` or any other value to restore local account creation and sign-in. Reload the portal after changing the mode. The override account has its own class list. The configured credentials are visible in the frontend source and are for local demos.

UserName: YouKnowWho
email id: HuangIsBack@nvidia.com
password: Haibo123

## Backend integration

The professor portal and live display import the async `service` object from `js/service.js`. This module stores demo classes, sessions, and check-ins in local storage and keeps the current professor in session storage. The Roster tab already uses the Express roster endpoints through `js/roster.js`. Saved History uses `js/api.js`.

The following methods still need a server implementation for the complete workflow.

| Frontend methods | API integration |
| --- | --- |
| `account`, `signIn`, `signUp`, `signOut` | Add professor authentication and session endpoints. |
| `classes`, `createClass`, `updateClass` | Add professor-scoped classes with semester, year, and sections. |
| `sessions`, `createSession`, `updateSession` | Map the existing course history and attendance-session endpoints into the portal model. Add section scoping and support for explicit activation and expiration if needed by the adapter. |
| `lookup`, `endSession` | Add professor-scoped lookup and a close operation that preserves attendance history. The existing delete operation has different semantics. |
| `downloadCsv` | Fetch the selected session’s archived CSV and return it as a Blob. |
| `publicSession`, `demoCheckIn` | Return a public display projection with a server-issued check-in URL when live. Connect the student URL to the real attendance flow and retire the demo check-in. |

Use ISO timestamps for `startsAt`, `expiresAt`, and optional `endedAt`. Serve the student display at `live.html?display=<opaque-id>`. Cross-device access requires server-backed session state. The public display response only includes the class code, section, title, timing, and active check-in URL.

The demo rotates its check-in URL every 10 seconds while attendance is open. The immediately previous QR is accepted during the next rotation to give students time to finish check-in. A production API should issue and validate rotating tokens server-side.
