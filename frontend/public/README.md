# AttendMe professor portal

From the repository root, run this standalone preview command:

```powershell
python -m http.server 8080 --bind 127.0.0.1 --directory frontend/public
```

Open [the local professor portal](http://127.0.0.1:8080/html/). The existing Express server also serves this directory at `/html/`. Use localhost or HTTPS so browser cryptography is available. Open the portal over HTTP instead of opening index.html directly. The standalone professor portal stores its demo data in the current browser.

Sign in, create a class, and create a session. Open the student display from the Live view. In the same browser profile, use **Open demo check-in** to obtain a sample student reference. Search for that reference from Overview, then end the session and download its CSV from History. The live display loads QRCode.js from the same CDN used by the existing portal and offers a check-in link if QRCode.js cannot load.

For PostgreSQL-backed history, open a class in the Express-served portal and choose **History → Load saved sessions**. Use **Search by session ID** at the top of Upcoming or History to filter sessions.

In the Express-served portal, open a class and choose **Roster**. Select a three-digit section to view, add, or remove its students. CSV imports use `UK_ID,linkblue_id,first_name,last_name` as the header. PostgreSQL stores rosters by course code and section. The standalone HTTP preview cannot access the roster API.

## Demo sign-in

With `mode` set to `"override"` in `js/auth-config.js`, sign in using the email and password in that file. Set `mode` to `"standard"` or any other value to restore local account creation and sign-in. Reload the portal after changing the mode. The override account has its own class list. The configured credentials are visible in the frontend source and are for local demos.

UserName: YouKnowWho
email id: HuangIsBack@nvidia.com
password: Haibo123

## Connecting a backend

The professor and student pages import the async `service` object from `js/service.js`. Replace that object with an HTTP adapter that preserves its method names and response shapes. The demo uses local storage for data and session storage for the current professor. Production authorization, password handling, timestamps, overlap checks, attendance validation, and QR credentials belong on the server.

| Frontend methods | API integration |
| --- | --- |
| `account`, `signIn`, `signUp`, `signOut` | Add professor authentication and session endpoints. |
| `classes`, `createClass` | Add professor-scoped classes with semester, year, and sections. |
| `sessions`, `createSession` | Map the existing course history and attendance-session endpoints into the portal model. Add section scoping and support for explicit activation and expiration if needed by the adapter. |
| `lookup`, `endSession` | Add professor-scoped lookup and a close operation that preserves attendance history. The existing delete operation has different semantics. |
| `downloadCsv` | Fetch the selected session’s archived CSV and return it as a Blob. |
| `publicSession`, `demoCheckIn` | Return a public display projection with a server-issued check-in URL when live. Connect the student URL to the real attendance flow and retire the demo check-in. |

Use ISO timestamps for `startsAt`, `expiresAt`, and optional `endedAt`. Serve the student display at `live.html?display=<opaque-id>`. Cross-device access requires server-backed session state. The public display response only includes the class code, section, title, timing, and active check-in URL.

The demo rotates its check-in URL every 10 seconds while attendance is open. The immediately previous QR is accepted during the next rotation to give students time to finish check-in. A production API should issue and validate rotating tokens server-side.
