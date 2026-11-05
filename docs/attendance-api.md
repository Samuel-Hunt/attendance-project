# Attendance API Documentation

File documenting how the frontend communicates with the server API code [`server.js`].
Server also serves web files from `/frontend/public` at `/`, not part of this API. 
If API endpoints added to the server code, please update the document accordingly.

- **Address (local):** `http://localhost:9000`
- **Login:** none yet
- **Format:** send and receive only JSON(optimally). For POST requests, add the header `Content-Type: application/json`.

## Endpoints

| Method | Path                           | What it does                      |
|--------|--------------------------------|-----------------------------------|
| GET    | `/students/:id`                | Look up a student                 |
| GET    | `/courses/:course_id/sessions` | List a course's sessions          |
| GET    | `/students/:id/records`        | List a student's check-ins        |
| POST   | `/students`                    | Create a student                  |
| POST   | `/attendance_sessions`         | Open a session (lasts 15 seconds) |
| POST   | `/attendance_records`          | Check a student in                |

## Reading data
Examples below show one request and the reply the server sends back, reply values are made up for illustration.

### GET /students/:id
Look up one student. Replace `:id` with ??.

**Request**
```sh
curl http://localhost:9000/students/12345678
```

**Reply:** a list holding the matching student. The list is empty if no student has that ID.
```json
[
  {
    "id": 1,
    "first_name": "Al",
    "last_name": "Allerson",
    "student_id": "12345678",
    "uk_id": "912345678"
  }
]
```

### GET /courses/:course_id/sessions
List every attendance session for a course in the db. Replace `:course_id` with the course ID, such as `CS498`.

**Request**
```sh
curl http://localhost:9000/courses/CS498/sessions
```

**Reply:** a list with one object per session. The list is empty if the course has none.
```json
[
  {
    "session_id": 7,
    "course_id": "CS498",
    "expires_at": "2026-11-04T14:00:15.000Z",
    "created_at": "2026-11-04T14:00:00.000Z"
  }
]
```

### GET /students/:id/records
List every check-in a student has made. Replace `:id` with the student's ID.

**Request**
```sh
curl http://localhost:9000/students/12345678/records
```

**Reply:** a list with one object per check-in. The list is empty if there are none.
```json
[
  {
    "record_id": 42,
    "session_id": 7,
    "student_id": 1,
    "device_id": "device-abc-123",
    "timestamp": "2026-11-04T14:00:05.000Z"
  }
]
```
Note that `student_id` here is the internal number (matching `id` in the student reply), not the text ID.

## Sending data

For POST routes, the request has three parts: the method (`-X POST`), a header saying the body is JSON (`-H`), and the JSON itself (`-d`). The reply is the object the server just created, in the same shape as the matching GET reply above.

### POST /students
Create a student.

**Send** (all text, all required): `student_id` (max 20), `first_name` (max 50), `last_name` (max 50), `uk_id` (max 20)

**Request**
```sh
curl -X POST http://localhost:9000/students \
  -H 'Content-Type: application/json' \
  -d '{"student_id":"12345678","first_name":"Al","last_name":"Allerson","uk_id":"912345678"}'
```

**Reply:** the new student object.

### POST /attendance_sessions
Open a check-in window for a course. It closes [15] seconds after it is created.

**Send:** `course_id` (text, required, max 20)

**Request**
```sh
curl -X POST http://localhost:9000/attendance_sessions \
  -H 'Content-Type: application/json' \
  -d '{"course_id":"CS498"}'
```

**Reply:** the new session object, including its `session_id`.

### POST /attendance_records
Check a student in to an open session. Fails with an error if the session doesn't exist or has expired.

**Send** (all required): `session_id` (a **number**, not text), `student_id` (text, the external ID), `device_id` (text, max 50)

**Request**
```sh
curl -X POST http://localhost:9000/attendance_records \
  -H 'Content-Type: application/json' \
  -d '{"session_id":7,"student_id":"12345678","device_id":"device-abc-123"}'
```

**Reply:** the new check-in record object.

## Responses

- Success: status `200`.
- Errors: `{ "error": "message" }` with status `400` (bad input, or session missing/expired) or `500` (anything else).

## Possible problems (not yet worked out)

These come from reading the code and need confirming or fixing by the team:

- Every `500` error message says "Database connection failed", even for things like duplicate students or text over the length limits, may want to 
  have more specific error messages from the server for later troubleshooting.
- Wrong URLs and broken JSON likely return an HTML page instead of JSON(maybe make everything return JSON for frontend handling?)

From Al:
- Checking in an unknown student may succeed with an empty student reference.
- The same student can check in to a session more than once.
