### README Version 1.1

# AttendMe — Deployment and Administration Guide

This README answers the question:

> If someone cloned this repository onto a fresh Ubuntu server, how would they understand, configure, deploy, operate, and troubleshoot the actual AttendMe application?

## 1. Project Overview

AttendMe is a web-based attendance application designed to facilitate student attendance tracking and verification.

The application consists of three primary components:

- **Frontend:** A student-facing web interface built with HTML, CSS, and JavaScript.
- **Backend:** A Node.js application using Express to serve the frontend, expose API endpoints, and process application requests.
- **Database:** A PostgreSQL database used to store student information, attendance sessions, and attendance records.

### Deployment Objective

This project documents the deployment and administration of AttendMe on an Ubuntu Server environment.

The intended deployment uses Docker Compose to manage two services:

- **Application service:** Runs the Node.js/Express backend and serves the frontend.
- **Database service:** Runs PostgreSQL and stores application data.

The objective is to provide a reproducible deployment that can be configured, started, operated, and maintained on a fresh Ubuntu server.

### Current Capabilities

The existing backend provides the following functionality:

- Serves the frontend's static HTML, CSS, and JavaScript files.
- Registers students and retrieves student information.
- Creates attendance sessions with expiration timestamps.
- Retrieves attendance sessions associated with a course.
- Records student attendance.
- Retrieves attendance records associated with a student.
- Stores application data in PostgreSQL.

The backend exposes these capabilities through HTTP API endpoints, while PostgreSQL maintains the underlying application data.

### Current Limitations

The current implementation does not yet provide the complete intended attendance-verification workflow. In particular:

- Real QR-code generation and verification are not implemented in the backend.
- Secure device registration and verification are not implemented.
- Backend authentication and authorization are not implemented.
- Canvas integration is not implemented.
- Some frontend functionality is simulated rather than connected to the backend API.

This guide documents the application as it currently exists and distinguishes implemented functionality from planned features.

## 2. System Architecture

### 2.1 High-Level Architecture

AttendMe consists of three primary components: a frontend, a backend application server, and a relational database.

Each component has a distinct responsibility:

- **Frontend:** Provides the user-facing web interface using HTML, CSS, and JavaScript.
- **Backend:** Uses Node.js and Express to serve frontend files, expose HTTP API endpoints, process application requests, and communicate with the database.
- **Database:** Uses PostgreSQL to persist student information, attendance sessions, and attendance records.

The backend acts as the intermediary between the frontend and the database. The frontend communicates with the backend over HTTP, while the backend uses the PostgreSQL client library (`pg`) to execute SQL queries.

#### Application Architecture

```mermaid
flowchart TD
    A[Client / Web Browser]
    B[Frontend - HTML, CSS, JavaScript]
    C[Backend - Node.js / Express]
    D[Database - PostgreSQL]

    A <-->|HTTP| B
    B <-->|HTTP API Requests| C
    C <-->|SQL Queries / PostgreSQL| D
```

#### Deployment Architecture

The application is intended to run on an Ubuntu Server using Docker Compose. The deployment consists of two primary containers:

1. **Application container:** Runs Node.js and Express, including the backend application logic and frontend static files.
2. **Database container:** Runs PostgreSQL and stores persistent application data.

Docker Compose manages both containers and provides a network through which they can communicate.

```text
Ubuntu Server
└── Docker Compose
    ├── Application Container
    │   ├── Node.js
    │   ├── Express
    │   ├── Frontend files
    │   └── Backend logic
    │
    └── Database Container
        └── PostgreSQL
```

The application and database run as separate services but operate together as one system.

**Note:** This describes the intended deployment architecture. The existing Docker configuration requires modification before this architecture is fully operational.

### 2.2 Frontend

#### HTML Structure

HTML (HyperText Markup Language) defines the structure and content of the AttendMe frontend. It provides the elements that the browser interprets and displays to the user.

The main frontend HTML files are located in `frontend/public/`.

The primary page, `index.html`, contains the following major elements:

- **Document declaration:** `<!DOCTYPE html>` identifies the document as modern HTML.
- **Head:** Contains metadata, the page title, and references to external and local resources.
- **Body:** Contains the visible content displayed to the user.
- **Script references:** Load JavaScript files that provide interactive functionality.

##### External and Local Resources

The AttendMe frontend uses both externally hosted resources and locally stored files.

Bootstrap is loaded from a Content Delivery Network (CDN), providing prebuilt CSS styling and JavaScript functionality.

The application also loads its own stylesheet and JavaScript:

```html
<link rel="stylesheet" href="style.css">

<script src="script.js"></script>
```

These relative paths reference files within `frontend/public/`, which are served by the Express application.

##### HTML and JavaScript Interaction

HTML elements can trigger JavaScript functions through event attributes.

For example, `index.html` contains:

```html
<button class="btn btn-primary" onclick="javaTest()">
    Kachow!!!
</button>
```

When clicked, the button calls the JavaScript function `javaTest()`, which is defined in the frontend JavaScript.

This demonstrates how HTML provides the page structure while JavaScript implements interactive behavior.

##### Browser Resource Loading

When a client requests the AttendMe website, the browser receives the HTML document from Express. It then parses the document and requests the referenced CSS and JavaScript resources.

The browser uses these resources to style the page, execute its interactive functionality, and render the completed interface.

This is an important distinction for troubleshooting AttendMe: if the page loads but looks wrong, we should investigate whether its CSS resources loaded successfully before assuming the HTML or Express server is broken.

#### CSS and Styling

CSS (Cascading Style Sheets) controls the visual presentation of HTML elements, including colors, fonts, spacing, borders, and layout.

AttendMe uses both Bootstrap and custom CSS.

**Bootstrap** is a frontend framework that provides prebuilt styling and reusable interface components. It is loaded externally through a Content Delivery Network (CDN).

Custom CSS provides additional styling specific to the AttendMe application.

##### Stylesheet Organization

The frontend currently contains two HTML pages, each referencing its own custom stylesheet:

| HTML Page | Custom Stylesheet |
|---|---|
| `index.html` | `style.css` |
| `stu_index.html` | `style2.css` |

Stylesheets are loaded through HTML `<link>` elements. For example:

```html
<link rel="stylesheet" href="style.css">
```

The browser requests the referenced stylesheet relative to the HTML document's location.

##### CSS Selectors

CSS rules use selectors to identify HTML elements and declarations to define their appearance.

For example, from `style.css`:

```css
body {
  background-color: #5a0ed5;
  font-family: Arial, sans-serif;
}
```

The `body` selector targets the document's body element, while `background-color` and `font-family` specify its visual properties.

Class selectors, such as `.card`, target HTML elements that contain the corresponding class name.

##### Responsive Design

The student portal stylesheet (`style2.css`) includes media queries to adapt the interface to different screen sizes.

For example:

```css
@media (max-width: 600px) {
    .portal-wrapper {
        margin: 20px 10px;
    }
}
```

This rule applies when the browser viewport is 600 pixels wide or narrower.

### Student Portal (`stu_index.html`)

The student portal provides the interface through which students begin the attendance-verification process.

Its HTML structure includes:

- A header identifying the AttendMe student portal.
- A progress indicator showing the three intended attendance steps: Student ID, Device Verification, and QR Code Scanning.
- A form that allows students to enter their university student ID.
- An initially hidden device-verification section.
- Status and message elements that JavaScript can update as the student progresses through the interface.

The student ID form uses the HTML `<form>` and `<input>` elements to collect user input. The form and its input field have unique IDs (`studentForm` and `studentId`) so that JavaScript can locate and interact with them.

The device-verification section uses Bootstrap's `d-none` utility class to remain hidden initially. JavaScript can remove this class to display the section when appropriate.

**Important:** HTML defines the structure and input fields, but it does not independently verify a student's identity, register a device, or record attendance. Those behaviors require application logic, and any security-sensitive verification must be performed by the backend.

The student portal also contains three additional interface sections:

**Device Verification**

The device-verification section displays a verification status and provides buttons to begin verification or return to the previous step. Its current interface explicitly identifies the functionality as a demonstration; it does not perform real device verification.

**QR Code Scanning**

The QR-scanning section contains a `qr-reader` element where the QR scanner interface can be displayed. The page loads the external `html5-qrcode` JavaScript library (version 2.3.8) to provide browser-based QR-scanning functionality.

The section also contains a button to initiate scanning and an element for displaying the scan result. The current page identifies this functionality as a demonstration and indicates that attendance is not yet recorded through the scanner.

**Attendance Result**

The attendance-result section provides elements for displaying the outcome of an attendance attempt. These include a result title, a result message, and an optional reference code.

These sections establish the intended user interface for the attendance workflow. Their actual behavior depends on the JavaScript implementation and backend integration.

#### JavaScript

The student portal uses `frontend/public/script.js` to handle user interaction and control the attendance workflow.

JavaScript accesses HTML elements through the DOM (Document Object Model). The DOM represents the HTML document as objects that JavaScript can inspect and modify.

For example, `document.getElementById()` retrieves an HTML element using its ID, while `document.querySelector()` retrieves an element using a CSS selector.

The frontend JavaScript currently handles the following operations:

**Student ID Entry**

- Listens for submission of the student ID form.
- Prevents the browser's default form-submission behavior using `event.preventDefault()`.
- Retrieves and trims the entered student ID.
- Checks that the field is not empty.
- Uses a regular expression to restrict input to letters, numbers, and hyphens.
- Displays validation errors when the input is invalid.
- Hides the student ID form and displays the device-verification section when the input passes validation.

**Device Verification Demonstration**

The current implementation simulates device verification using JavaScript's `setTimeout()` function.

After a 1.5-second delay, the application displays a successful demo-verification status and advances to the QR-scanning section.

This is not real device verification. The current implementation does not contact the backend or check whether the device is registered.

**QR Code Scanning**

The frontend uses the external `html5-qrcode` library to access the device camera and decode QR codes.

The scanner is initialized when the student clicks the Scan QR Code button. When a QR code is successfully decoded, its contents are passed to a callback function.

The application then stops the camera and processes the decoded value through its frontend JavaScript.

**Frontend and Backend Separation**

The frontend JavaScript is responsible for collecting input, controlling the interface, and handling browser-side operations. It must not be treated as the authority for student identity, device registration, or attendance verification.

Those security-sensitive operations must be handled and validated by the backend.

**QR Validation and Demo Attendance Results**

The current QR-scanning implementation compares the decoded QR contents against a hardcoded value stored in the `validQR` variable.

If the scanned contents match, the frontend:

- Retrieves the entered student ID.
- Combines the test session ID and student ID to create a unique key.
- Generates a demonstration reference code if one does not already exist for that key.
- Displays a simulated attendance-success message.

The reference codes are stored in a JavaScript `Map` named `demoReferences`. This data exists only in browser memory and is not persisted to the database.

If the scanned QR contents do not match the hardcoded value, the application displays an error message and allows the student to scan again. This comparison does not establish whether a QR code has actually expired.

**Future Backend Integration**

The JavaScript includes a `showAttendanceRecorded()` function intended to display a successful attendance result after the backend confirms that an attendance record has been created.

However, the current frontend does not call this function. It also does not make HTTP requests to the Express backend.

Consequently, the current demonstration does not authenticate students, verify registered devices, validate attendance sessions against the database, or persist attendance records through the student portal.

**Progress Indicator and Navigation**

The `updateProgress()` function updates the visual progress indicator by changing the active CSS class and the `aria-current` attribute on the corresponding step.

The Back button returns the student to the ID-entry form and resets the demonstration's device-verification state.

### 2.3 Backend

The AttendMe backend is implemented using Node.js and Express. It is responsible for handling HTTP requests, executing application logic, and communicating with the PostgreSQL database.

The main backend entry point is `server.js`, located in the project root.

**Application Initialization**

The backend imports the following modules:

- `express`: Provides the framework used to create the HTTP application and define API routes.
- `path`: Provides utilities for constructing filesystem paths.
- `./db`: Imports the PostgreSQL connection pool defined in `db.js`.

The Express application is initialized using `const app = express()`.

**Middleware**

The application registers two middleware functions:

- `express.json()` parses incoming JSON request bodies and makes the resulting data available through `req.body`.
- `express.static()` serves frontend files from the `frontend/public` directory.

**Accessing Request Data**

Express provides a `req` (request) object containing information sent by the client. The location of that information determines which property is used to access it:

- `req.body` contains data submitted in the request body, commonly as JSON in POST requests. The `express.json()` middleware makes parsed JSON available here:

```css
POST /students
Content-Type: application/json

{
    "student_id": "ABC123",
    "first_name": "John",
    "last_name": "Smith",
    "uk_id": "jsmith"
}
```

- `req.params` contains values extracted from placeholders in the URL path. For example, `/students/ABC123` can match `/students/:id`, making `ABC123` available through `req.params.id`.

```css
app.get('/students/:id', (req, res) => {
    const studentId = req.params.id;
});
```

- `req.query` contains values passed through URL query parameters. For example, `/students?id=ABC123` makes `ABC123` available through `req.query.id`.

```css
GET /students?id=ABC123
const studentId = req.query.id;
```

These properties allow backend routes to access information supplied by the frontend. The specific property used depends on how the client sends the information.

**Frontend Hosting**

The Express application serves the frontend directly from `frontend/public` using:

```javascript
app.use(express.static(path.join(__dirname, 'frontend', 'public')));
```

This allows the browser to retrieve the application's HTML, CSS, and JavaScript files through HTTP requests handled by the same Express server that provides the backend API.

For example, the root URL (`/`) serves `index.html`, while `/stu_index.html` serves the student portal.

### API Routes and Request Handling

The Express backend defines API routes that determine how incoming HTTP requests are handled. Each route specifies an HTTP method, a URL pattern, and the application logic to execute when a matching request arrives.

For example, the application defines the following route:

```javascript
app.get('/students/:id', async(req, res) => {
    try {
        const student_ID = req.params.id;

        const result = await pool.query(
            "SELECT * FROM students WHERE student_id = $1",
            [student_ID]
        );

        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});
```

This route handles HTTP GET requests to `/students/:id`, where `:id` is a URL parameter representing the requested student's university ID.

The request is processed as follows:

1. **Route matching:** Express matches the incoming GET request to `/students/:id`.
2. **Parameter extraction:** `req.params.id` retrieves the student ID supplied in the URL.
3. **Database query:** `pool.query()` executes a parameterized SQL query against the `students` table. The `$1` placeholder represents the value supplied separately in the second argument, helping prevent SQL injection.
4. **Database results:** The `pg` library returns the query results. The `result.rows` property contains the matching database records.
5. **HTTP response:** `res.json(result.rows)` sends the retrieved records back to the client as a JSON response.

**Error Handling**

The route uses `try` and `catch` blocks to handle errors during database operations.

- If the query succeeds, Express returns the resulting records as JSON.
- If the query succeeds but finds no matching student, `result.rows` is an empty array (`[]`). The current implementation returns this array with HTTP status `200 OK`.
- If the database operation fails, execution enters the `catch` block, logs the error on the server, and returns an HTTP `500 Internal Server Error` response.

This separation allows the backend to distinguish between a successful query that returns no records and an actual database operation failure.

**Handling Queries That Return Multiple Records**

The previous example demonstrates retrieving a student's information using a unique student ID. Because the `student_id` column has a UNIQUE constraint, this query can return at most one matching student record.

However, not all database queries are limited to a single result. For example, a course can have multiple attendance sessions throughout a semester. The backend must therefore be able to retrieve and return multiple matching database records when necessary.

The following example demonstrates how this works using the `GET /courses/:course_id/sessions` endpoint:

**Returning Multiple Database Records**

A SQL query using `SELECT` can return multiple rows when more than one database record matches the specified condition.

For example, the following query retrieves all attendance sessions associated with a particular course:

```sql
SELECT * FROM attendance_sessions WHERE course_id = $1
```

If the course has three attendance sessions, PostgreSQL returns all three matching records.

The `pg` library makes these records available through `result.rows`, which is an array of objects representing the returned database rows.

For example, if CS498 has three attendance sessions, `result.rows` might contain:

```javascript
[
    {
        session_id: 1,
        course_id: "CS498",
        expires_at: "2026-11-02T10:15:00",
        created_at: "2026-11-02T10:00:00"
    },
    {
        session_id: 2,
        course_id: "CS498",
        expires_at: "2026-11-04T10:15:00",
        created_at: "2026-11-04T10:00:00"
    },
    {
        session_id: 3,
        course_id: "CS498",
        expires_at: "2026-11-06T10:15:00",
        created_at: "2026-11-06T10:00:00"
    }
]
```

These are illustrative records, not actual data from the database.

Depending on the query results:

- No matching records: `result.rows` contains an empty array (`[]`).
- One matching record: `result.rows` contains an array with one object.
- Multiple matching records: `result.rows` contains an array with multiple objects.

The backend then uses `res.json(result.rows)` to return the entire array to the client.

This is particularly useful for AttendMe because a single course can have multiple attendance sessions throughout a semester.
