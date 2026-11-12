# Attendance API Documentation

File documenting how the frontend communicates with the server API code [`server.js`].
Server also serves web files from `/frontend/public` at `/`, not part of this API. 
If API endpoints added to the server code, please update the document accordingly.

- **Address (local):** `http://localhost:9000`
- **Login:** none yet
- **Format:** send and receive only JSON(optimally). For POST requests, add the header `Content-Type: application/json`.

## Endpoints

| Method | Path                                                      | What it does                             |
|--------|-----------------------------------------------------------|------------------------------------------|
| GET    | `/students/:id`                                           | Look up a student by UK ID               |
| GET    | `/courses/:course_id/sessions`                            | List a course's sessions                 |
| GET    | `/students/:id/records`                                   | List a student's check-ins               |
| GET    | `/students/:linkblue_id/session/:reference_code/records`  | Get one student's check-in for a session |
| POST   | `/students`                                               | Create a student                         |
| POST   | `/attendance_sessions`                                    | Open a session (lasts 15 seconds)        |
| POST   | `/attendance_records`                                     | Check a student in                       |
| DELETE | `/students/:UK_ID`                                        | Delete a student                         |
| DELETE | `/attendance_sessions/:session_serial_id`                 | Delete a session                         |
| DELETE | `/attendance_sessions/:session_serial_id/students/:UK_ID` | Delete one student's check-in            |

## The IDs (read this first)

Each table has an internal number the database assigns, plus text IDs that people or the frontend supply. Mixing them up is the easiest mistake to make.

| Thing    | Internal number (database assigns)         | Text IDs                                                                          |
|----------|--------------------------------------------|-----------------------------------------------------------------------------------|
| Student  | `id`                                       | `UK_ID` (max 20, unique) and `linkblue_id` (max 20, unique), both sent by the frontend |
| Session  | `session_serial_id`                        | `session_id` (max 50, unique), sent by the frontend when creating a session       |
| Check-in | `record_id`                                | `reference_code` (max 50, required by the database, see Possible problems)        |

- Student routes in URLs and request bodies use the **UK ID**, except the check-in lookup, which uses the **linkblue ID**.
- Check-in records store the student's internal `id` in their `student_id` field, not a text ID.
- Check-ins and session deletes use the session's **number** (`session_serial_id`), not its text `session_id`.
- Request bodies use `UK_ID`, but replies use lowercase `uk_id` (Postgres lowercases unquoted column names).

## Reading data
Examples below show one request and the reply the server sends back, reply values are made up for illustration.

### GET /students/:id
Look up one student. Replace `:id` with the student's UK ID.

**Request**
```sh
curl http://localhost:9000/students/912345678
```

**Reply:** a list holding the matching student. The list is empty if no student has that UK ID.
```json
[
  {
    "id": 1,
    "first_name": "Al",
    "last_name": "Allerson",
    "uk_id": "912345678",
    "linkblue_id": "aall222"
  }
]
```

### GET /courses/:course_id/sessions
List every attendance session for a course in the db. Replace `:course_id` with the course ID, such as `CS498`. Spaces around the ID are removed and the ID is converted to uppercase before searching, so `cs498` finds `CS498`.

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
`session_serial_id` is the number used to check a student in or delete a session.

### GET /students/:id/records
List every check-in a student has made. Replace `:id` with the student's UK ID.

**Request**
```sh
curl http://localhost:9000/students/912345678/records
```

**Reply:** a list with one object per check-in. The list is empty if there are none.
```json
[
  {
    "record_id": 42,
    "session_serial_id": 7,
    "student_id": 1,
    "reference_code": "ref123",
    "device_id": "device-abc-123",
    "timestamp": "2026-11-04T14:00:05.000Z"
  }
]
```
`student_id` here is the internal number (matching `id` in the student reply), not the UK ID.

### GET /students/:linkblue_id/session/:reference_code/records
**Currently broken, see Possible problems.** Intended to look up one student's check-in for one session. Replace `:linkblue_id` with the student's linkblue ID and `:reference_code` with the reference code. The path says `session` (singular), unlike the other session routes.

**Request**
```sh
curl http://localhost:9000/students/aall222/session/ref123/records
```

**Reply (intended):** a single check-in object (not a list), in the same shape as one item of the list above. If there is no matching check-in, the reply is status `404` with `{ "error": "No attendance record found for this student in this session" }`, not an empty list.

As written, the server searches for `reference_code` on the sessions table, where that column does not exist, so every request currently returns `500`.

## Sending data

For POST routes, the request has three parts: the method (`-X POST`), a header saying the body is JSON (`-H`), and the JSON itself (`-d`). The reply is the object the server just created, in the same shape as the matching GET reply above. Field names in request bodies are case-sensitive, so `UK_ID` must be uppercase.

### POST /students
Create a student.

**Send** (all text, all required): `UK_ID` (max 20, unique), `first_name` (max 50), `last_name` (max 50), `linkblue_id` (max 20, unique)

**Request**
```sh
curl -X POST http://localhost:9000/students \
  -H 'Content-Type: application/json' \
  -d '{"UK_ID":"912345678","first_name":"Al","last_name":"Allerson","linkblue_id":"aall222"}'
```

**Reply:** the new student object.

### POST /attendance_sessions
Open a check-in window for a course. It closes [15] seconds after it is created.

**Send** (all text, all required): `course_id` (max 20), `session_id` (max 50, unique)

**Request**
```sh
curl -X POST http://localhost:9000/attendance_sessions \
  -H 'Content-Type: application/json' \
  -d '{"course_id":"CS498","session_id":"abc123"}'
```

**Reply:** the new session object, including its `session_serial_id`.

The course ID is saved exactly as sent. Send it in uppercase, because the course lookup above searches for the uppercase version. Reusing a `session_id` that already exists returns a `500`.

### POST /attendance_records
**Currently broken, see Possible problems.** Intended to check a student in to an open session. Fails with an error if the session doesn't exist or has expired (`400`), or if the student already checked in to this session (`409`).

**Send** (all required): `session_serial_id` (a **number**, not text), `UK_ID` (text), `device_id` (text, max 50)

**Request**
```sh
curl -X POST http://localhost:9000/attendance_records \
  -H 'Content-Type: application/json' \
  -d '{"session_serial_id":7,"UK_ID":"912345678","device_id":"device-abc-123"}'
```

**Reply (intended):** the new check-in record object.

As written, the server does not insert a `reference_code`, but the database requires one, so a request that passes validation currently returns `500`. There is also no way to send one, since the server does not read it from the request body.

## Deleting data

DELETE routes send no body. The ID goes in the URL, and the reply is a message plus the row that was deleted. There is no login, so anyone who can reach the server can delete data. Deleting a student or a session also deletes all of its check-ins automatically, and those are not listed in the reply.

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
  "deletedRecord": { "record_id": 42, "session_serial_id": 7, "student_id": 1, "reference_code": "ref123", "device_id": "device-abc-123", "timestamp": "2026-11-04T14:00:05.000Z" }
}
```

## Responses

- Success: status `200`, including creates and deletes.
- Errors: `{ "error": "message" }` with status:
  - `400`: bad input, or session missing/expired.
  - `404`: nothing found. Only the single check-in lookup and the DELETE routes use this. The other GET routes return an empty list instead.
  - `409`: student already checked in to this session (`POST /attendance_records` only).
  - `500`: anything else. The message is always "Database connection failed".

## Possible problems (not yet worked out)

These come from reading the code and `init.sql` and need confirming or fixing by the team:

- **`POST /attendance_records` always fails.** `attendance_records.reference_code` is `NOT NULL` with no default, but the route inserts only `session_serial_id`, `student_id`, and `device_id`. Fix: have the route read `reference_code` from the request body and insert it, or drop the `NOT NULL`.
- **The check-in lookup route always fails.** It filters on `asess.reference_code`, but `reference_code` is a column of `attendance_records`, not `attendance_sessions`. Fix: filter on `ar.reference_code` (or decide which table should own the code).
- Every `500` error message says "Database connection failed", even for things like duplicate students, a repeated `session_id`, or text over the length limits, may want to 
  have more specific error messages from the server for later troubleshooting.
- Wrong URLs and broken JSON likely return an HTML page instead of JSON(maybe make everything return JSON for frontend handling?)
- The course lookup uppercases the course ID, but `POST /attendance_sessions` saves it as sent, so a session created as `cs498` can never be found.
- DELETE routes have no login, and they cascade: one request can remove many check-ins.
- A non-numeric `:session_serial_id` in a DELETE URL returns a `500`.
- The two session IDs are easy to confuse: `session_id` is text chosen by the frontend, `session_serial_id` is the number the database assigns.

From Al:
- Checking in an unknown student may succeed with an empty student reference. `attendance_records.student_id` still allows nulls, and the unique constraint does not block repeated nulls.
- ~~The same student can check in to a session more than once.~~ Blocked by the `unique_student_session` constraint in `init.sql`, returns `409` (not yet tested, and only reachable once the `reference_code` problem is fixed).
- A request with no JSON body (or without the `Content-Type` header) on a POST most likely returns `500` instead of `400`, because the server reads fields from a body that doesn't exist. Not yet tested.
- Only the course lookup trims spaces from its input. Student IDs, `session_id`, and `linkblue_id` are saved and searched exactly as sent, so `" 912345678"` will not match `"912345678"`.
- Nothing stops the same `device_id` from checking in several different students to one session.
- A non-whole `session_serial_id` in `POST /attendance_records` (such as `7.5`) passes the "is a number" check but most likely fails in the database with a `500`.