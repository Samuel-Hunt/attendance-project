# Attendance API Documentation

File documenting how the frontend communicates with the server API code [`server.js`].
Server also serves web files from `/frontend/public` at `/`, not part of this API. 
If API endpoints added to the server code, please update the document accordingly.

- **Address (local):** `http://localhost:9000`
- **Login:** none yet
- **Format:** send and receive only JSON(optimally). For POST requests, add the header `Content-Type: application/json`.

## Endpoints

| Method | Path                                                        | What it does                                | api.js function     |
|--------|-------------------------------------------------------------|---------------------------------------------|---------------------|
| GET    | `/students/:id`                                             | Look up a student by UK ID                  | -                   |
| GET    | `/courses/:course_id/sessions`                              | List a course's sessions, newest first      | `getCourseSessions` |
| GET    | `/students/:id/records`                                     | List a student's check-ins                  | -                   |
| GET    | `/records/:reference_code`                                  | Look up one check-in by its reference code  | -                   |
| GET    | `/sessions/:session_id/records`                             | List who checked in to a session            | -                   |
| GET    | `/'sessions/:session_id`                                    | Look up a specific session                  | -                   |
| GET    | `/courses/:course_id/sections/:section_number/roster`       | List students in a course and section       | -                   |
| POST   | `/students`                                                 | Create a student                            | -                   |
| POST   | `/courses/:course_id/sections/:section_number/roster`       | Add a single student to a course roster     | -                   |
| POST   | `/courses/:course_id/sections/:section_number/roster/bulk`  | Add an entire roster of students to a course| -                   |
| POST   | `/attendance_sessions`                                      | Open a session (15 seconds by default)      | `createSession`     |
| POST   | `/attendance_records`                                       | Check a student in                          | -                   |
| PATCH  | `/attendance_records/:reference_code`                       | updates students status for override        | -                   |
| PATCH  | `/courses/:course_id/sections/:section_number`              | allows renaming of courseID and section_num | - 
| DELETE | `/students/:UK_ID`                                          | Delete a student                            | -                   |
| DELETE | `/attendance_sessions/:session_id`                          | Delete a session by session_id              | -                   |
| DELETE | `/courses/:course_id/sections/:section_number/roster/:UK_ID`| removes student from a roster               | -                   |
| DELETE | `/attendance_records/:reference_code`                       | Delete one student's check-in               | -                   |

## Frontend functions (api.js)

`frontend/public/js/api.js` wraps routes in functions so pages never write `fetch()` or URLs. Load it before the page's own script:

```html
<script src="../js/api.js"></script>
<script src="../js/your-page.js"></script>
```

Every function follows the same pattern. Success returns the data. Any failure throws an Error with `.message`, and `.status` if the server replied (`undefined` means the server could not be reached). Calls must be inside an `async` function.

```javascript
try {
  const sessions = await api.getCourseSessions("CS498");
  if (sessions.length === 0) {
    // none found: show a message
  } else {
    // show them
  }
} catch (e) {
  // show e.message
}
```

| Function                                         | Returns                                              | Notes                                                                                           |
|--------------------------------------------------|------------------------------------------------------|-------------------------------------------------------------------------------------------------|
| `api.getCourseSessions(courseId)`                | Array of session objects, newest first; `[]` if none | Case and spaces in `courseId` are ignored by the server                                         |
| `api.createSession(courseId, sessionId, durationSeconds)` | The new session object                      | `duration` is optional (server default 15). The server currently saves `courseId` and `sessionId` exactly as sent, so pass `courseId` in uppercase with no spaces |

Session objects have the fields shown under `GET /courses/:course_id/sessions` below. Field names are the server's (snake_case) and are returned untouched. Times are text: use `new Date(session.expires_at)` to compare or format.

## The IDs (read this first)

Each table has an internal number the database assigns, plus text IDs. Mixing them up is the easiest mistake to make.

| Thing    | Internal number (database assigns) | Text IDs                                                                                         |
|----------|------------------------------------|--------------------------------------------------------------------------------------------------|
| Student  | `id`                               | `UK_ID` (max 20, unique) and `linkblue_id` (max 20, unique), both sent by the frontend           |
| Session  | `session_serial_id`                | `session_id` (max 50, unique), sent by the frontend when creating a session                      |
| Check-in | `record_id`                        | `reference_code`, generated by the server (8 uppercase hex characters) and returned in the reply |

- Student routes use the **UK ID** in URLs and request bodies. `linkblue_id` is only stored when a student is created. No route searches by it.
- Deleting a session uses its **number** (`session_serial_id`). Checking in accepts either the number or the text `session_id`. `GET /sessions/:session_id/records` uses the text `session_id`.
- The read routes for check-ins no longer return `record_id`, `session_serial_id`, or the student's internal `id`. Only the check-in response (`POST /attendance_records`) shows them.
- Request bodies use `UK_ID`, but replies use lowercase `uk_id` (Postgres lowercases unquoted column names).

## Reading data
Examples below show one request and the reply the server sends back, reply values are made up for illustration.

### GET /students/:id
Look up one student. Replace `:id` with the student's UK ID. Spaces anywhere in the ID are removed before searching. Case is not changed.

**Request**
```sh
curl http://localhost:9000/students/912345678
```

**Reply:** a single student object (not a list).
```json
{
  "id": 1,
  "first_name": "Al",
  "last_name": "Allerson",
  "uk_id": "912345678",
  "linkblue_id": "aall222"
}
```
If no student has that UK ID, the reply is status `404` with `{ "error": "UK_ID cannot be found in the table" }`.

### GET /courses/:course_id/sessions
List every attendance session for a course, including expired ones, newest first. Replace `:course_id` with the course ID, such as `CS498`. Spaces anywhere in the ID are removed and the ID is converted to uppercase before searching, so `cs498` and `CS 498` both find `CS498`.

**Request**
```sh
curl http://localhost:9000/courses/CS498/sessions
```

**Reply:** a list with one object per session. The list is empty if the course has none.
```json
[
  {
    "session_serial_id": 7,
    "course_id": "CS498",
    "expires_at": "2026-11-04T14:00:15.000Z",
    "created_at": "2026-11-04T14:00:00.000Z",
    "session_id": "abc123"
  }
]
```
`session_serial_id` is the number used to delete a session. Compare `expires_at` to the current time to tell whether a session is still open.

### GET /students/:id/records
List every check-in a student has made, newest first. Replace `:id` with the student's UK ID (spaces anywhere are removed).

**Request**
```sh
curl http://localhost:9000/students/912345678/records
```

**Reply:** a list with one object per check-in. The list is empty if there are none, and also if no student has that UK ID.
```json
[
  {
    "course_id": "CS498",
    "reference_code": "4A9F2C1B",
    "timestamp": "2026-11-04T14:00:05.000Z"
  }
]
```

### GET /records/:reference_code
Look up one check-in by the reference code that the check-in returned. Spaces are removed and the code is converted to uppercase before searching.

**Request**
```sh
curl http://localhost:9000/records/4A9F2C1B
```

**Reply:** a single object (not a list), with details of the check-in and its session.
```json
{
  "reference_code": "4A9F2C1B",
  "timestamp": "2026-11-04T14:00:05.000Z",
  "course_id": "CS498",
  "created_at": "2026-11-04T14:00:00.000Z",
  "expires_at": "2026-11-04T14:00:15.000Z"
}
```
If no check-in has that code, the reply is status `404` with `{ "error": "No attendance record found for this reference code" }`.

### GET /sessions/:session_id/records
List every student who checked in to a session, sorted by last name, then first name. Replace `:session_id` with the session's **text** ID (not the number). Spaces are removed, but case is not changed, so the ID must match exactly.

**Request**
```sh
curl http://localhost:9000/sessions/abc123/records
```

**Reply:** a list with one object per check-in. The list is empty if nobody checked in, and also if no session has that ID.
```json
[
  {
    "first_name": "Al",
    "last_name": "Allerson",
    "uk_id": "912345678",
    "reference_code": "4A9F2C1B",
    "timestamp": "2026-11-04T14:00:05.000Z"
  }
]
```

## Sending data

For POST routes, the request has three parts: the method (`-X POST`), a header saying the body is JSON (`-H`), and the JSON itself (`-d`). Field names in request bodies are case-sensitive, so `UK_ID` must be uppercase.
### POST /courses/:course_id/roster/bulk
create roster via CSV

contract for data standarization
```json
{
  "students": [
    {
      "UK_ID": "12345678",
      "first_name": "Milena",
      "last_name": "Frank",
      "linkblue_id": "MFRA222"
    }
  ]
}
```


### POST /students
Create a student.

**Send** (all text, all required): `UK_ID` (max 20, unique), `first_name` (max 50), `last_name` (max 50), `linkblue_id` (max 20, unique)

**Request**
```sh
curl -X POST http://localhost:9000/students \
  -H 'Content-Type: application/json' \
  -d '{"UK_ID":"912345678","first_name":"Al","last_name":"Allerson","linkblue_id":"aall222"}'
```

**Reply:** the new student object. Values are saved exactly as sent, so a `UK_ID` containing spaces would be saved with them and could never be found by the lookup routes, which remove spaces. A duplicate `UK_ID` or `linkblue_id`, or text over the length limits, returns `500` "Database connection failed".

### POST /attendance_sessions
Open a check-in window for a course. By default it closes 15 seconds after it is created, and `duration` can change that.

**Send:** `course_id` (text, required, max 20), `session_id` (text, required, max 50, unique), `duration` (number of seconds, optional, must be greater than 0, default 15)

**Request**
```sh
curl -X POST http://localhost:9000/attendance_sessions \
  -H 'Content-Type: application/json' \
  -d '{"course_id":"CS498","session_id":"abc123","duration":60}'
```

**Reply:** the new session object, including its `session_serial_id` and `expires_at`.

Both IDs are saved exactly as sent. Send `course_id` in uppercase with no spaces, because the course lookup searches for that form and a session saved as `cs498` can never be found. Reusing a `session_id` returns `500` with `"error": "Internal Server Error"`, plus `details` (the database's message) and `code` (`"23505"` means a duplicate). A bad `duration` returns `400`.

### POST /attendance_records
Check a student in to an open session. The server generates the reference code, so the frontend does not send one.

**Send:** `UK_ID` and the text `session_id`, both required. Set `override` to `true` to request an override and optionally include `notes` (up to 255 characters).

**Request**
```sh
curl -X POST http://localhost:9000/attendance_records \
  -H 'Content-Type: application/json' \
  -d '{"session_id":"abc123","UK_ID":"912345678"}'
```

**Reply:** status `200` and the updated attendance record, including its `reference_code`.
```json
{
  "record_id": 42,
  "session_serial_id": 7,
  "student_id": 1,
  "reference_code": "4A9F2C1B",
  "timestamp": "2026-11-04T14:00:05.000Z"
}
```

Errors, in the order the server checks them:

| Status | When                                                                       |
|--------|----------------------------------------------------------------------------|
| `400`  | `UK_ID` or `session_id` missing or empty                                   |
| `400`  | The session does not exist or has expired                                  |
| `404`  | No student has that UK ID                                                  |
| `409`  | This student already checked in to this session                            |
| `500`  | Anything else, with `"error": "Database connection failed"` and `details`  |

## Deleting data

DELETE routes send no body. The ID goes in the URL, and the reply is a message plus the row that was deleted. There is no login, so anyone who can reach the server can delete data. Deleting a student or a session also deletes all of its check-ins automatically, and those are not listed in the reply. Unlike the GET routes, the DELETE routes do not remove spaces from what they are given.

### DELETE /students/:UK_ID
Delete a student and all of their check-ins. Replace `:UK_ID` with the student's UK ID.

**Request**
```sh
curl -X DELETE http://localhost:9000/students/912345678
```

**Reply:** status `404` with `{ "error": "Student not found" }` if no student has that UK ID. Otherwise:
```json
{
  "message": "Student deleted successfully",
  "student": { "id": 1, "first_name": "Al", "last_name": "Allerson", "uk_id": "912345678", "linkblue_id": "aall222" }
}
```

### DELETE /attendance_sessions/:session_serial_id
Delete a session and all of its check-ins. Replace `:session_serial_id` with the session's number.

**Request**
```sh
curl -X DELETE http://localhost:9000/attendance_sessions/7
```

**Reply:** status `404` with `{ "error": "Session not found" }` if no session has that number. Otherwise:
```json
{
  "message": "Session deleted successfully",
  "session": { "session_serial_id": 7, "course_id": "CS498", "expires_at": "2026-11-04T14:00:15.000Z", "created_at": "2026-11-04T14:00:00.000Z", "session_id": "abc123" }
}
```

### DELETE /attendance_sessions/:session_serial_id/students/:UK_ID
Delete one student's check-in for one session.

**Request**
```sh
curl -X DELETE http://localhost:9000/attendance_sessions/7/students/912345678
```

**Reply:** status `404` with `{ "error": "Check-in record not found for this student in this session" }` if there is no such check-in. Otherwise:
```json
{
  "message": "Student check-in removed",
  "deletedRecord": { "record_id": 42, "session_serial_id": 7, "student_id": 1, "reference_code": "4A9F2C1B", "timestamp": "2026-11-04T14:00:05.000Z" }
}
```

## Responses

- Success: status `200`, including creates and deletes, except `POST /attendance_records`, which returns `201`.
- Errors: `{ "error": "message" }` with status:
  - `400`: bad input, or session missing/expired.
  - `404`: nothing found. Used by the student lookup, the reference code lookup, check-in for an unknown student, and the DELETE routes. The other GET routes return an empty list instead.
  - `409`: student already checked in to this session (`POST /attendance_records` only).
  - `500`: anything else. Most routes say "Database connection failed". `POST /attendance_sessions` and `POST /attendance_records` also include a `details` field with the database's message (and `code` for sessions).

## Possible problems (not yet worked out)

These come from reading the code and `init.sql` and need confirming or fixing by the team:
- DELETE routes have no login, and they cascade: one request can remove many check-ins.
- The two session IDs are easy to confuse: `session_id` is text chosen by the frontend, `session_serial_id` is the number the database assigns.

From Al:
- A request with no JSON body (or without the `Content-Type` header) on a POST most likely returns `500` instead of `400`, because the server reads fields from a body that doesn't exist. Not yet tested.
- Only the GET routes and the check-in route clean their input (removing spaces, and uppercasing course and reference codes). The other POST routes and the DELETE routes use text exactly as sent.
- `GET /sessions/:session_id/records` and `GET /students/:id/records` return `[]` both for "nothing found" and for an unknown ID, so a page cannot tell the two apart.
- The read routes for check-ins do not return `session_serial_id`, so a page cannot build the "delete one check-in" URL from their replies without another lookup.
- `reference_code` is not unique in the database, and `GET /records/:reference_code` returns whichever matching row the database finds first. A repeat is very unlikely but possible.
- ~~Checking in an unknown student may succeed with an empty student reference.~~ Now returns `404`. The database column still allows nulls, but this route no longer produces them (not yet tested).
- ~~The same student can check in to a session more than once.~~ Blocked by the `unique_student_session` constraint in `init.sql`, returns `409` (not yet tested).

## Verified classroom QR

Apply `database/qr-verification.sql` to an existing database. New Compose volumes run it at initialization after the base schema.

- Create a verified session with the existing `POST /attendance_sessions` route. Send `course_id`, `section_number`, `duration`, a UUID in `qr_session_id`, and a random 64-character lowercase hex `qr_owner_key`. Keep the key in the classroom display browser. Retrying the same display ID and key returns the existing session.
- `POST /attendance_sessions/:session_id/qr` returns the token and rotation timestamps for the caller with the matching `X-AttendMe-QR-Key`. The database retains the current and previous issued token hashes. Each rotation lasts five seconds.
- `POST /attendance_sessions/:session_id/checkins` accepts `{ "token": "...", "student_id": "LINKBLUE" }`. A valid code and enrolled student update an Absent record to Present. The response includes the saved reference code. Non-override submissions for verified sessions must use this route.
- `POST /attendance_sessions/:session_id/close` requires the display key and invalidates both codes. Session expiration also prevents check-in.

QR verification establishes that the code was issued for the session and is still accepted. Linkblue matching checks enrollment. The API does not authenticate the student or professor account.
