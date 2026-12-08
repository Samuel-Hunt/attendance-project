### README Version 1.5

# AttendMe — Deployment and Administration Guide

This README answers the question:

> If someone cloned this repository onto a fresh Ubuntu server, how would they understand, configure, deploy, operate, and troubleshoot the actual AttendMe application?

## 1. Quick Overview

AttendMe is a web-based attendance application designed to facilitate student attendance tracking and verification.

The application consists of three primary components:

- **Frontend:** A student-facing web interface built with HTML, CSS, and JavaScript.
- **Backend:** A Node.js application using Express to serve the frontend, expose API endpoints, and process application requests.
- **Database:** A PostgreSQL database used to store student information, attendance sessions, and attendance records.

### Deployment Objective

This project documents the deployment and administration of AttendMe on an Ubuntu Server environment (running locally via Docker).

The intended deployment uses Docker Compose to manage two services:

- **Application service:** Runs the Node.js/Express backend and serves the frontend.
- **Database service:** Runs PostgreSQL and stores application data.

The objective is to provide a reproducible deployment that can be configured, started, operated, and maintained on a fresh Ubuntu server.

### Current Capabilities

The existing backend provides the following functionality:

- Serves the frontend's static HTML, CSS, and JavaScript files.
- Serves the Professor Portal and Student Portal.
- Registers students and retrieves student information.
- Creates attendance sessions with expiration timestamps.
- Retrieves attendance sessions associated with a course, including the Professor Portal's course session-history feature.
- Defines routes for submitting and retrieving attendance records.
- Stores application data in PostgreSQL.

The attendance-record creation route currently has a database-schema mismatch: `reference_code` is required by the database but is not included in the route's INSERT statement. As a result, attendance-record submissions currently fail with a server error until that mismatch is resolved.

The backend exposes these capabilities through HTTP API endpoints, while PostgreSQL maintains the underlying application data.

### Current Limitations

The current implementation does not yet provide the complete intended attendance-verification workflow. In particular:

- Real QR-code generation and verification are not implemented in the backend.
- Secure device registration and verification are not implemented.
- Backend authentication and authorization are not implemented.
- Canvas integration is not implemented.
- Most frontend attendance functionality remains simulated rather than connected to the backend API. The Professor Portal's course session-history feature is an exception: it retrieves saved sessions through the backend API.

This guide documents the application as it currently exists and distinguishes implemented functionality from planned features.

## 2. Build and Test

This section provides the practical steps for obtaining AttendMe, configuring the required environment, building the Docker image, starting the application, and verifying that the deployment works. The detailed explanations of the architecture and configuration are in Section 3.

### 2.1 Build and Run Procedure

The following procedure describes how to obtain, configure, build, run, and verify AttendMe on a fresh Ubuntu server or other host with Docker Engine and the Docker Compose plugin installed.

**Prerequisites**

The server or local build environment should have:

- (Only required for server hosting) A supported Ubuntu installation.
- Docker Engine installed and running.
- Docker Compose available through the Docker CLI.
- Git installed.
- Access to the private AttendMe repository.
- Network access to retrieve the required Docker images.

The deployment documented here was tested on Ubuntu 26.04.1 LTS with Docker Engine 29.9.3 and Docker Compose 5.7.0. Other Docker-capable Linux environments should be able to use the same Compose workflow, subject to their Docker installation and network configuration.

**1. Clone the Repository**

Clone the repository onto the Ubuntu server and enter the project directory:

```bash
git clone <REPOSITORY_SSH_URL>
cd attendance-project
```

Repository access must be configured before cloning if the repository is private.

**2: Configure Environment Variables**

Copy the provided environment configuration template:

```bash
cp .env.example .env
```

Open the newly created `.env` file:

```bash
nano .env
```

Replace the placeholder value for `DB_PASSWORD` with a password of your choice. Save the file before continuing.

The `.env` file contains the local database configuration and credentials required by Docker Compose and the AttendMe application. It must not be committed to Git.

**3. Validate the Compose Configuration**

Before building or starting the services, validate the Compose configuration:

```bash
docker compose config --quiet
```

This checks whether Compose can parse and resolve the configuration.

A successful execution produces no output and returns exit status `0`.

This helps identify configuration and interpolation problems before attempting deployment.

**4. Build the Application Image**

Build the custom AttendMe application image:

```bash
docker compose build app
```

Compose reads the `build` configuration for the `app` service and executes the repository's Dockerfile.

The resulting image contains Node.js, the application source code, and the installed npm dependencies.

The PostgreSQL image does not need a custom build because Compose uses the official `postgres:16-alpine` image.

**5. Start the Services**

Start both services in detached mode:

```bash
docker compose up -d
```

Compose creates the required resources and starts the containers.

During the initial deployment, this includes:

- Pulling the PostgreSQL image if it is not available locally.
- Creating the default project network.
- Creating the named PostgreSQL volume.
- Starting the database container.
- Initializing PostgreSQL if its data directory is empty.
- Executing the initialization SQL file.
- Starting the AttendMe application container.

The `-d` option runs the containers in the background rather than keeping the terminal attached to their output.

**6. Verify Container Status**

Check the status of the services:

```bash
docker compose ps
```

Both services should report a running status.

The application should show a port mapping similar to:

```text
0.0.0.0:9000->9000/tcp
```

The PostgreSQL service should show port `5432/tcp` without a host port mapping.

**7. Access the Application**

From a browser that can reach the Ubuntu server, navigate to:

```text
http://<UBUNTU_SERVER_IP>:9000
```

If running the container locally, use:

```text
http://localhost:9000
```

The application's availability depends on the server's network connectivity and firewall configuration.

### 2.2 Deployment Verification and Testing

After deployment, several checks can be performed to confirm that the containers started successfully, PostgreSQL initialized correctly, and the application can communicate with the database.

**Checking Application Logs**

Run:

```bash
docker compose logs app
```

The current `server.js` startup message is:

```text
=== SERVER RESTARTED: NEW ROUTES ACTIVE ===
```

This confirms that the container executed the npm startup script and launched the Express application. The message is a fixed console message; the server listens on port `9000`.

The application startup sequence can also be seen in the logs:

```text
> attendance-project@1.0.0 start
> node server.js
```

**Checking Database Logs**

Run:

```bash
docker compose logs db
```

During initial initialization, the logs should indicate that PostgreSQL:

- Initialized its database cluster.
- Created the configured database.
- Executed `/docker-entrypoint-initdb.d/init.sql`.
- Created the application's tables.
- Completed initialization.
- Started the PostgreSQL server and became ready to accept connections.

The initial deployment produced three successful `CREATE TABLE` messages.

**Inspecting Database Tables**

The database can be accessed directly using PostgreSQL's command-line client inside the running database container.

Run:

```bash
docker compose exec db psql -U postgres -d CS498 -c '\dt'
```

Command breakdown:

- `docker compose exec db` executes a command inside the running database service's container.
- `psql` launches the PostgreSQL command-line client.
- `-U postgres` specifies the database user.
- `-d CS498` selects the database.
- `-c '\dt'` executes the command to list database tables and then exits.

The expected result includes:

```text
 Schema |        Name         | Type  |  Owner
--------+---------------------+-------+----------
 public | attendance_records  | table | postgres
 public | attendance_sessions | table | postgres
 public | students            | table | postgres
```

This verifies that the three expected tables exist in the initialized database.

**Testing the Application API**

The application can also be tested using `curl`, which sends HTTP requests directly to the server. The repository includes `requests.rest` for the VS Code REST Client, but some request examples in that file do not match the current route definitions. In particular, the session-creation example omits the required `session_id`, and the attendance-record example uses `session_id` instead of `session_serial_id`. Use the request formats documented in this README or verify the REST Client examples against `server.js` before relying on them. The attendance-record creation route also currently fails because it does not insert the required `reference_code` value.

For example:

```bash
curl -i http://localhost:9000/students/NOT_A_REAL_ID
```

This sends an HTTP GET request to the `GET /students/:id` endpoint.

The request uses a deliberately nonexistent student ID.

The expected response is:

```text
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

[]
```

The response demonstrates several things:

1. The request successfully reached the Express application.
2. Express matched the request to the student lookup route.
3. The backend extracted the student ID from the URL.
4. The backend executed its parameterized SQL query through the PostgreSQL connection pool.
5. PostgreSQL successfully processed the query.
6. No matching student record was found.
7. Express returned the empty result array as JSON with HTTP status `200 OK`.

An empty array is expected in this test because the requested student ID does not exist.

This is a successful database communication test, not an application error.

The test verifies the application-to-database communication path in addition to basic HTTP connectivity.

## 3. Implementation Details

This section preserves the technical documentation explaining how AttendMe is structured and implemented. It covers the frontend, backend API, database, Docker configuration, networking, persistent storage, and administration.

### 3.1 System Architecture

#### 3.1.1 High-Level Architecture

AttendMe uses a three-tier architecture consisting of a frontend, backend, and database.

- **Frontend:** The client-side interface built with HTML, CSS, and JavaScript. It provides the Professor Portal and Student Portal.
- **Backend:** A Node.js application using Express.js. It serves the frontend's static files and exposes REST API endpoints for managing students, attendance sessions, and attendance records.
- **Database:** A PostgreSQL database that stores student information, attendance sessions, and attendance records.

The frontend and backend are hosted by the same Node.js application. When a user visits the application, their browser sends an HTTP request to the Express server, which serves the appropriate HTML, CSS, and JavaScript files. The browser then executes the frontend JavaScript locally.

The frontend has limited integration with the backend API. The Professor Portal's course session-history form uses `session-history.js` to send a request to `GET /courses/:course_id/sessions` and display saved sessions. The other professor-side session creation and QR-code operations, as well as the student-side attendance workflow, currently operate independently using browser-side JavaScript and do not submit attendance data to the backend. The remaining backend API routes can be tested separately using an HTTP client such as `curl` or the VS Code REST Client. Some examples in the repository's `requests.rest` file are stale and should be checked against the current route definitions.

The backend communicates with PostgreSQL to execute SQL queries and retrieve or modify application data.

The following diagram illustrates the current architecture:

```mermaid
flowchart TD
    A[Client / Web Browser]
    B[Backend - Node.js / Express]
    C[Frontend - HTML, CSS, JavaScript]
    D[Database - PostgreSQL]

    A <-->|HTTP: Static Files and Session History API| B
    B -->|Serves| C
    B <-->|SQL Queries / PostgreSQL| D
```

The application is deployed using Docker Compose, which manages the backend and database as separate containers. The backend container exposes port `9000` to the host, allowing users to access the application through a web browser. The PostgreSQL container uses port `5432` internally and is not directly exposed to the host.

This architecture was successfully deployed and tested on an Ubuntu virtual machine.

#### 3.1.2 Frontend

##### HTML Structure

HTML (HyperText Markup Language) defines the structure and content of the AttendMe frontend. It provides the elements that the browser interprets and displays to the user.

The frontend HTML files are located in `frontend/public/html/`.

The frontend contains separate pages for the professor and student portals:

| HTML Page | Purpose |
|---|---|
| `index.html` | Main Professor Portal |
| `legacy-professor.html` | Earlier professor landing page with session creation and history |
| `create_sess.html` | Professor session creation form |
| `active_sess.html` | Displays an active professor session and its QR code |
| `stu_index.html` | Student Portal landing page and attendance workflow |

Express redirects the root URL to `/html/`, which serves the main Professor Portal. The earlier portal is available at `/html/legacy-professor.html`. Use an HTTP server to preview the pages so browser modules load. The pages reference CSS, JavaScript, and images relative to the html directory.

The HTML documents contain the following major elements:

- **Document declaration:** `<!DOCTYPE html>` identifies the document as modern HTML.
- **Head:** Contains metadata, the page title, and references to external and local resources.
- **Body:** Contains the visible content displayed to the user.
- **Script references:** Load JavaScript files that provide interactive functionality.

###### External and Local Resources

The AttendMe frontend uses both externally hosted resources and locally stored files.

Bootstrap is loaded from a Content Delivery Network (CDN), providing prebuilt CSS styling and JavaScript functionality. Some pages also load Bootstrap Icons.

The application also loads its own stylesheets and JavaScript files. For example, the professor pages reference:

```html
<link rel="stylesheet" href="../css/style1.css">
<script src="../js/professor.js"></script>
```

The student portal uses its own stylesheet and JavaScript:

```html
<link rel="stylesheet" href="../css/style2.css">
<script src="../js/student.js"></script>
```

These relative paths reference files within `frontend/public/`, which are served by the Express application.

Additional external JavaScript libraries provide QR code functionality:

- The professor portal uses `qrcodejs` to generate QR codes.
- The student portal uses `html5-qrcode` to access the camera and scan QR codes.

###### HTML and JavaScript Interaction

HTML elements can trigger JavaScript functions through event attributes or JavaScript event listeners.

For example, the professor landing page contains a prominent call-to-action labeled **Create attendance sessions and generate QR codes for your students**. This element links to `create_sess.html`, where the professor can enter session information.

JavaScript then handles the session creation workflow and navigation to the active session page.

This demonstrates how HTML provides the page structure and navigation while JavaScript implements interactive functionality.

###### Browser Resource Loading

When a client requests the AttendMe website, the browser receives the HTML document from Express. It then parses the document and requests the referenced CSS and JavaScript resources.

The browser uses these resources to style the page, execute its interactive functionality, and render the completed interface.

This is an important distinction for troubleshooting AttendMe: if the page loads but looks wrong, we should investigate whether its CSS resources loaded successfully before assuming the HTML or Express server is broken.

##### CSS and Styling

CSS (Cascading Style Sheets) controls the visual presentation of HTML elements, including colors, fonts, spacing, borders, and layout.

AttendMe uses both Bootstrap and custom CSS.

**Bootstrap** is a frontend framework that provides prebuilt styling and reusable interface components. It is loaded externally through a Content Delivery Network (CDN).

Custom CSS provides additional styling specific to the AttendMe application.

###### Stylesheet Organization

Edit `frontend/public/css/theme.css` to change the shared theme. Set `--color-primary` and `--color-primary-hover` for actions, `--color-secondary` for the header and secondary actions, and `--color-accent` for the header border. The spacing, typography, width, radius, and control-height variables in the same file govern shared sizing.

Use `.shell` and `.page` for page content, `.shell-narrow` for single-column forms, and `.panel` for cards. For controls, use `.button`, `.button.secondary`, and `.control` on standalone pages. Bootstrap pages use the corresponding Bootstrap classes, which inherit the same theme.

Replace `frontend/public/images/attendme-logo.svg` to update the browser tab icon. The header uses `frontend/public/images/attendme-wordmark.svg`. Use Bootstrap Icons for interface icons. Mark decorative icons with `aria-hidden="true"` and give icon-only controls an accessible name.

The frontend uses separate custom stylesheets for the professor and student portals:

| HTML Page | Custom Stylesheet |
|---|---|
| `legacy-professor.html` | `/css/style1.css` |
| `create_sess.html` | `/css/style1.css` |
| `active_sess.html` | `/css/style1.css` |
| `stu_index.html` | `/css/style2.css` |

Stylesheets are loaded through HTML `<link>` elements. For example:

```html
<link rel="stylesheet" href="../css/style1.css">
```

The browser requests the referenced stylesheet relative to the HTML document's location.

###### CSS Selectors

CSS rules use selectors to identify HTML elements and declarations to define their appearance.

For example, a class selector such as `.prof-home` targets HTML elements that contain the corresponding class name.

A CSS rule can then define the appearance of those elements through declarations such as `background-color`, `font-family`, and `padding`.

###### Responsive Design

The student portal stylesheet (`/css/style2.css`) includes media queries to adapt the interface to different screen sizes.

For example:

```css
@media (max-width: 600px) {
    .portal-wrapper {
        margin: 20px 10px;
    }
}
```

This rule applies when the browser viewport is 600 pixels wide or narrower.

##### Professor Portal

The professor portal allows instructors to create demonstration attendance sessions and generate QR codes for students. The landing page also provides a course session-history feature that retrieves saved sessions from the backend.

It consists of three primary pages:

- `legacy-professor.html` — Earlier Professor Portal landing page. Provides access to attendance session creation.
- `create_sess.html` — Session creation form. Collects the class name, course number, section number, and session date.
- `active_sess.html` — Active session page. Displays session information, a shareable student portal link, and a dynamically refreshed QR code.

The professor-side functionality is implemented in `professor.js`, which handles:

- Collecting and validating session information entered through the session creation form.
- Generating a demonstration session ID and storing session information in the browser's `sessionStorage`.
- Navigating to the active session page and displaying the saved session information.
- Generating a student portal URL containing the session information as URL query parameters.
- Copying the student portal link to the clipboard.
- Generating QR codes containing session information, a randomly generated token, and a timestamp.
- Refreshing the demonstration QR code every 10 seconds.
- Ending the session, stopping the QR refresh timer, and returning to the professor landing page.

The earlier Professor Portal landing page (`legacy-professor.html`) also includes a **Course Session History** form. Its `session-history.js` script sends a browser `fetch()` request to `GET /courses/:course_id/sessions` and displays the saved sessions returned by the backend. This is the current frontend's limited use of the API. The optional session filter currently converts the entered value to a number, while the database's `session_id` column is a string; consequently, filtering by a numeric value may not match the returned string session IDs.

The professor portal uses `/css/style1.css` for its custom styling. Bootstrap and Bootstrap Icons are loaded from external CDNs where referenced by the HTML pages.

##### Student Portal (`stu_index.html`)

The student portal provides the interface through which students begin the attendance-verification process.

Its HTML structure includes:

- A header identifying the AttendMe student portal.
- A progress indicator showing the intended attendance steps: Student ID, Device Verification, and QR Code Scanning.
- A form that allows students to enter their university student ID.
- A device-verification section.
- Status and message elements that JavaScript can update as the student progresses through the interface.

The student ID form uses the HTML `<form>` and `<input>` elements to collect user input. JavaScript uses these elements to retrieve and validate the entered student ID.

**Important:** HTML defines the structure and input fields, but it does not independently verify a student's identity, register a device, or record attendance. Those behaviors require application logic, and any security-sensitive verification must be performed by the backend.

The student portal also contains interface sections for the following operations:

**Device Verification**

The device-verification section displays a verification status and provides controls for beginning verification or returning to the previous step. Its current functionality is simulated; it does not perform actual device verification.

**QR Code Scanning**

The QR-scanning section provides an area where the scanner interface can be displayed. The page uses the external `html5-qrcode` JavaScript library to provide browser-based QR-scanning functionality.

The section also provides controls for initiating scanning and displaying the scan result.

**Attendance Result**

The attendance-result section provides elements for displaying the outcome of an attendance attempt. These include a result title, a result message, and a reference code.

These sections establish the intended user interface for the attendance workflow. Their actual behavior depends on the JavaScript implementation and backend integration.

##### JavaScript

The frontend uses separate JavaScript files for the professor and student portals:

- `frontend/public/js/professor.js` handles professor-side session creation and QR code generation.
- `frontend/public/js/session-history.js` retrieves saved course sessions from `GET /courses/:course_id/sessions` and displays them on the Professor Portal landing page.
- `frontend/public/js/student.js` handles student-side input, device-verification simulation, QR scanning, and demonstration attendance results.

JavaScript accesses HTML elements through the DOM (Document Object Model). The DOM represents the HTML document as objects that JavaScript can inspect and modify.

For example, `document.getElementById()` retrieves an HTML element using its ID, while `document.querySelector()` retrieves an element using a CSS selector.

###### Professor Portal Functionality

The professor-side JavaScript currently handles the following operations:

- Collects and validates session information entered by the professor.
- Generates a session ID for demonstration purposes.
- Stores the session information in browser `sessionStorage`.
- Retrieves the stored session information when the active session page loads.
- Generates a student portal URL containing session information as query parameters.
- Generates QR codes using the `qrcodejs` library.
- Refreshes the QR code every 10 seconds, generating a new token and timestamp.
- Ends the session and clears the active session state.

The professor-side session-creation and session-ending functions do not currently send requests to the backend API. The separate `session-history.js` script does retrieve saved course sessions through the backend's `GET /courses/:course_id/sessions` route.

###### Student ID Entry

The student-side JavaScript handles submission of the student ID form.

- Listens for submission of the student ID form.
- Prevents the browser's default form-submission behavior.
- Retrieves and validates the entered student ID.
- Checks that the field is not empty.
- Uses a regular expression to restrict input to letters, numbers, and hyphens.
- Displays validation errors when the input is invalid.
- Advances the interface to the device-verification step when the input passes validation.

###### Device Verification Demonstration

The current implementation simulates device verification using JavaScript's `setTimeout()` function.

After a 1.5-second delay, the application displays a demonstration verification status and advances the student through the workflow.

This is not real device verification. The current implementation does not contact the backend or check whether the device is registered.

###### QR Code Scanning

The student-side JavaScript uses the external `html5-qrcode` library to access the device camera and decode QR codes.

The scanner is initialized when the student starts scanning. When a QR code is successfully decoded, its contents are passed to a callback function for processing.

The application then stops the camera and processes the decoded value through its frontend JavaScript.

###### QR Scanning Results and Demonstration Attendance

The current QR-scanning implementation uses demonstration logic to determine what result to display.

- A specific hardcoded test QR value triggers an expired-QR response.
- After repeated unsuccessful scans, the student can access a demonstration attendance override request.
- Other decoded QR values are treated as successful scans for demonstration purposes.
- A reference code is generated and displayed with the simulated attendance-success message.

These results are handled in the browser. A successful scan does not establish that a valid attendance session exists or that an attendance record has been saved in PostgreSQL.

###### Attendance Override Requests

The student portal allows an attendance override request after repeated unsuccessful scans.

The current implementation stores override requests in the browser's `localStorage`. They are not submitted to a backend endpoint or persisted in the PostgreSQL database.

###### Frontend and Backend Separation

The frontend JavaScript is responsible for collecting input, controlling the interface, and handling browser-side operations. It must not be treated as the authority for student identity, device registration, or attendance verification.

Those security-sensitive operations must be handled and validated by the backend.

###### Future Backend Integration

The frontend currently makes one limited API request: the Professor Portal's session-history form retrieves saved course sessions using `GET /courses/:course_id/sessions`. However, the frontend does not yet send session-creation requests, student check-in requests, or attendance-override requests to the backend.

Consequently, the student-facing demonstration does not authenticate students, verify registered devices, validate scanned QR codes against database sessions, or persist attendance records through the student portal. The session information and QR codes generated by `professor.js` remain browser-side demonstration data and are not saved through `POST /attendance_sessions`.

The backend defines separate API operations for student registration, session creation, and attendance records, but the corresponding workflows have not yet been integrated into the frontend.

#### 3.1.3 Backend

The AttendMe backend is implemented using Node.js and Express. It is responsible for handling HTTP requests, executing application logic, and communicating with the PostgreSQL database.

The main backend entry point is `server.js`, located in the project root.

**Application Initialization**

The backend imports the following modules:

- `express`: Provides the framework used to create the HTTP application and define API routes.
- `path`: Provides utilities for constructing filesystem paths.
- `./db`: Imports the PostgreSQL connection pool defined in `db.js`.

The Express application is initialized using `const app = express()`.

The `db.js` module creates and exports a PostgreSQL connection pool using the `pg` package. The pool uses the database connection settings supplied through environment variables.

A connection pool allows the application to reuse database connections instead of establishing a new connection for every query.

**Middleware**

The application registers two middleware functions:

- `express.json()` parses incoming JSON request bodies and makes the resulting data available through `req.body`.
- `express.static()` serves frontend files from the `frontend/public` directory.

Middleware functions execute as part of Express's request-processing pipeline. They can process incoming requests before those requests reach their corresponding route handlers.

**Accessing Request Data**

Express provides a `req` (request) object containing information sent by the client. The location of that information determines which property is used to access it:

- `req.body` contains data submitted in the request body, commonly as JSON in POST requests. The `express.json()` middleware makes parsed JSON available here.

For example, a request to register a student can include:

```http
POST /students
Content-Type: application/json

{
    "first_name": "Samuel",
    "last_name": "Hunt",
    "UK_ID": "12345678",
    "linkblue_id": "shun222"
}
```

The backend can access these values through `req.body.first_name`, `req.body.last_name`, `req.body.UK_ID`, and `req.body.linkblue_id`.

- `req.params` contains values extracted from placeholders in the URL path. For example, `/students/12345678` can match `/students/:id`, making `12345678` available through `req.params.id`.

```javascript
app.get('/students/:id', (req, res) => {
    const studentId = req.params.id;
});
```

- `req.query` contains values passed through URL query parameters. For example, `/students?id=12345678` makes `12345678` available through `req.query.id`.

```javascript
const studentId = req.query.id;
```

The current API routes primarily use `req.body` for POST requests and `req.params` for GET and DELETE requests. The `req.query` property is available through Express but is not currently used by the supplied routes.

These properties allow backend routes to access information supplied by the client. The specific property used depends on how the client sends the information.

**Frontend Hosting**

The Express application serves the frontend directly from `frontend/public` using:

```javascript
app.use(express.static(path.join(__dirname, 'frontend', 'public')));
```

This allows the browser to retrieve the application's HTML, CSS, and JavaScript files through HTTP requests handled by the same Express server that provides the backend API.

For example:

- `/` redirects to `/html/`, the main Professor Portal.
- `/html/stu_index.html` serves the student portal. The old `/stu_index.html` URL redirects there.

The Express server listens on port `9000`, which is also the application port published through Docker Compose.

##### API Routes and Request Handling

The Express backend defines API routes that determine how incoming HTTP requests are handled. Each route specifies an HTTP method, a URL pattern, and the application logic to execute when a matching request arrives.

The current backend provides endpoints for creating, retrieving, and deleting student and attendance information. It also defines a LinkBlue/reference-code lookup route intended to retrieve a student's attendance record for a particular session.

These operations correspond to three of the four common database operations known as CRUD:

- **Create:** Add new records.
- **Read:** Retrieve existing records.
- **Update:** Modify existing records.
- **Delete:** Remove existing records.

The current implementation includes POST, GET, and DELETE routes. It does not yet include PUT or PATCH routes for updating existing records.

###### Current API Endpoints

The following table summarizes the routes implemented in `server.js`.

| HTTP Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/students` | Registers a new student. |
| `GET` | `/students/:id` | Retrieves a student using their UK ID. |
| `GET` | `/students/:id/records` | Retrieves attendance records associated with a student. |
| `GET` | `/students/:linkblue_id/session/:reference_code/records` | Intended to retrieve a student's attendance record using their LinkBlue ID and a reference code; currently fails because the SQL query references a nonexistent column. |
| `POST` | `/attendance_sessions` | Creates a new attendance session. |
| `GET` | `/courses/:course_id/sessions` | Retrieves attendance sessions associated with a course. |
| `POST` | `/attendance_records` | Attempts to record a student's attendance in a session; currently fails because the required `reference_code` is not inserted. |
| `DELETE` | `/students/:UK_ID` | Deletes a student using their UK ID. |
| `DELETE` | `/attendance_sessions/:session_serial_id` | Deletes an attendance session using its database-generated numeric ID. |
| `DELETE` | `/attendance_sessions/:session_serial_id/students/:UK_ID` | Deletes a specific student's attendance record from a session. |

The endpoints use URL parameters and JSON request bodies to identify records and provide the information needed to perform database operations.

###### Create Operations (POST)

POST requests are used to create new database records.

**Registering a Student**

The `POST /students` endpoint registers a new student.

The request body must contain:

```json
{
    "first_name": "Samuel",
    "last_name": "Hunt",
    "UK_ID": "12345678",
    "linkblue_id": "shun222"
}
```

The backend retrieves these values through `req.body`, checks that each required field is a non-empty string, and inserts the student into the `students` table.

The SQL operation uses a parameterized query and returns the newly created database record.

**Creating an Attendance Session**

The `POST /attendance_sessions` endpoint creates a new attendance session.

Its request body must contain both the course identifier and a unique session identifier:

```json
{
    "course_id": "CS498",
    "session_id": "SES-2026-001"
}
```

The backend validates that both `course_id` and `session_id` are non-empty strings before inserting the session into the `attendance_sessions` table. The `session_id` value is a text identifier supplied by the client; the database separately generates the numeric `session_serial_id` primary key.

The backend also assigns an expiration timestamp by calculating 15 seconds beyond the current database timestamp:

```sql
CURRENT_TIMESTAMP + INTERVAL '15 seconds'
```

The database returns the newly created session record, including its generated session ID and expiration timestamp.

**Recording Student Attendance**

The `POST /attendance_records` endpoint creates an attendance record associating a student with an attendance session.

Its request body contains:

```json
{
    "session_serial_id": 2,
    "UK_ID": "12345678",
    "device_id": "macbook-air-sam"
}
```

The backend performs the following operations:

1. Validates that `session_serial_id` is a number.
2. Checks that `UK_ID` and `device_id` are non-empty strings.
3. Checks that the specified attendance session exists and has not expired.
4. Attempts to insert a new record into `attendance_records`, associating the session with the student identified by their UK ID and the supplied device ID.
5. If the database insert succeeds, the route returns the newly created row. In the current schema, the insert fails because the required `reference_code` value is omitted.

The session expiration check is important because it prevents the backend from accepting an attendance submission for a session that has already expired. However, the current route does not insert the `reference_code` column, even though `database/init.sql` defines `attendance_records.reference_code` as `NOT NULL` with no default value. As a result, a request that passes validation and the session check fails during the database INSERT and returns HTTP `500`. The route currently has no request-body field for supplying the required reference code.

###### Read Operations (GET)

GET requests retrieve existing records from the database without creating or modifying them.

**Retrieving a Student**

The `GET /students/:id` endpoint retrieves a student using their UK ID.

For example:

```http
GET /students/12345678
```

The backend extracts the supplied ID from `req.params.id` and executes a parameterized SQL query against the `students` table.

The query uses the `UK_ID` column to locate the corresponding student.

If a matching student exists, the backend returns the matching database record as JSON. If no matching student exists, the query returns an empty array.

**Retrieving Attendance Sessions for a Course**

The `GET /courses/:course_id/sessions` endpoint retrieves attendance sessions associated with a particular course.

For example:

```http
GET /courses/CS498/sessions
```

The backend extracts the course identifier from `req.params.course_id` and executes a query against the `attendance_sessions` table.

Conceptually, the query is:

```sql
SELECT * FROM attendance_sessions WHERE course_id = $1
```

The `$1` placeholder represents the course identifier supplied separately as a query parameter to the PostgreSQL client.

A course can have multiple attendance sessions throughout a semester. Therefore, this endpoint can return multiple database records.

**Retrieving Attendance Records for a Student**

The `GET /students/:id/records` endpoint retrieves attendance records associated with a particular student.

For example:

```http
GET /students/12345678/records
```

The backend uses the supplied UK ID to identify the corresponding student in the `students` table. It then retrieves attendance records associated with that student's internal database ID.

This allows the application to retrieve a student's attendance history without requiring the client to know the student's internal PostgreSQL ID.

**Retrieving a Student's Attendance Record by LinkBlue ID and Reference Code**

The `GET /students/:linkblue_id/session/:reference_code/records` endpoint is intended to retrieve a particular attendance record using the student's LinkBlue ID and the attendance reference code.

For example:

```http
GET /students/shun222/session/ATT-ABC123/records
```

The route extracts `linkblue_id` and `reference_code` from the URL, joins `attendance_records` to `students` and `attendance_sessions`, and is intended to return the matching attendance record as a JSON object. If no record is found, the route returns HTTP `404 Not Found`.

**Current implementation issue:** The SQL query currently filters on `asess.reference_code`, where `asess` is the alias for `attendance_sessions`. However, `database/init.sql` defines `reference_code` on `attendance_records`, not `attendance_sessions`. The query therefore references a nonexistent column and the route returns HTTP `500` rather than performing the intended lookup.

**Troubleshooting performed (resolution pending database-owner review)**

The issue was investigated by checking the actual PostgreSQL table definitions and then running a simplified version of the endpoint's SQL query directly against the database.

First, the following commands were used to inspect the two relevant tables:

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\d attendance_sessions"'
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\d attendance_records"'
```

The `\d` command is a PostgreSQL `psql` inspection command. It displays a table's columns and other structural information. The output confirmed that `attendance_sessions` does not contain a `reference_code` column, while `attendance_records` does contain that column and defines it as `NOT NULL`.

Next, the following read-only query was run to reproduce the column error:

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT ar.record_id FROM attendance_records ar JOIN attendance_sessions asess ON ar.session_serial_id = asess.session_serial_id WHERE asess.reference_code IS NOT NULL;"'
```

The query returned:

```text
ERROR: column asess.reference_code does not exist
```

In this query, `ar` is an alias for `attendance_records`, and `asess` is an alias for `attendance_sessions`. The `JOIN` connects each attendance record to its session through the matching `session_serial_id` values. The `WHERE` clause then attempts to filter the results using `asess.reference_code`. PostgreSQL reports an error because that column is not present in `attendance_sessions`. The query only reads data; it does not insert, update, or delete anything. The `IS NOT NULL` condition is only there to make PostgreSQL resolve the column name; matching data is not required to demonstrate that the column is missing.

**Possible resolution — requires confirmation:** The correct change depends on where the application is intended to store the reference code:

- If the reference code belongs to an individual attendance record, the query should filter on `ar.reference_code = $2` instead of `asess.reference_code = $2`.
- If the reference code belongs to the attendance session as a whole, the database schema would need to define that column on `attendance_sessions`, and the existing `asess.reference_code` filter may then be appropriate.

The current schema places `reference_code` on `attendance_records`, but that alone does not establish the intended data model. No code or schema change has been made as part of this troubleshooting. The database owner should verify which table is supposed to own the reference code before a fix is selected, implemented, or committed.

###### Delete Operations (DELETE)

DELETE requests remove existing records from the database.

**Deleting a Student**

The `DELETE /students/:UK_ID` endpoint deletes a student using their UK ID.

For example:

```http
DELETE /students/12345678
```

The backend attempts to delete the matching student record and returns the deleted record in its response.

If no matching student exists, the endpoint returns HTTP status `404 Not Found`.

**Deleting an Attendance Session**

The `DELETE /attendance_sessions/:session_serial_id` endpoint deletes an attendance session using its database-generated numeric ID.

For example:

```http
DELETE /attendance_sessions/2
```

The backend attempts to delete the specified session.

If the session does not exist, it returns HTTP status `404 Not Found`. Otherwise, it returns a confirmation message and the deleted session record.

The database's foreign-key relationships determine how associated attendance records are handled when a session is deleted.

**Deleting a Specific Student Attendance Record**

The `DELETE /attendance_sessions/:session_serial_id/students/:UK_ID` endpoint removes a particular student's attendance record from a specified session.

For example:

```http
DELETE /attendance_sessions/2/students/12345678
```

The backend uses the session ID and UK ID to identify the attendance record to delete.

This operation removes the student's attendance record from that particular session rather than deleting the student or the entire session.

If no matching attendance record exists, the endpoint returns HTTP status `404 Not Found`.

###### Parameterized SQL Queries

The backend uses parameterized SQL queries when supplying values to database operations.

For example:

```javascript
const result = await pool.query(
    "SELECT * FROM students WHERE UK_ID = $1",
    [studentId]
);
```

The SQL statement contains a `$1` placeholder. The actual value is supplied separately through the array in the second argument.

The PostgreSQL client handles the parameter separately from the SQL statement itself.

This is important because it helps prevent SQL injection, a vulnerability in which an attacker attempts to manipulate a database query by supplying malicious input.

Rather than directly inserting user-provided values into SQL strings, the application supplies them as parameters.

###### Database Query Results

The `pg` library returns query results through an object containing several properties.

One of the most commonly used properties is `result.rows`.

The `result.rows` property contains an array of objects representing the records returned by the SQL query.

For example, if a course has three attendance sessions, the result might resemble:

```javascript
[
    {
        session_serial_id: 1,
        session_id: "SES-2026-001",
        course_id: "CS498",
        expires_at: "2026-11-02T10:00:15"
    },
    {
        session_serial_id: 2,
        session_id: "SES-2026-002",
        course_id: "CS498",
        expires_at: "2026-11-04T10:00:15"
    },
    {
        session_serial_id: 3,
        session_id: "SES-2026-003",
        course_id: "CS498",
        expires_at: "2026-11-06T10:00:15"
    }
]
```

These are illustrative records, not actual data from the database.

Depending on the query results:

- No matching records: `result.rows` contains an empty array (`[]`).
- One matching record: `result.rows` contains an array with one object.
- Multiple matching records: `result.rows` contains an array with multiple objects.

For INSERT and DELETE operations, the backend also uses SQL's `RETURNING` clause to retrieve the affected database record.

This allows the application to return the newly created or deleted record to the client without executing a separate SELECT query.

###### HTTP Responses and Error Handling

After processing a request, the backend sends an HTTP response to the client.

The response typically contains a status code and, when appropriate, a JSON body.

Common responses in the current implementation include:

| HTTP Status | Meaning |
|---|---|
| `200 OK` | The request was successfully processed. |
| `201 Created` | Not currently used by the supplied routes; the POST routes return their results using the default successful response status. |
| `400 Bad Request` | The request contains invalid or missing required input. |
| `404 Not Found` | The requested record does not exist. |
| `500 Internal Server Error` | A database operation or other server-side operation failed. |

The route handlers use `try` and `catch` blocks to handle errors during database operations.

For example:

```javascript
try {
    const result = await pool.query(
        "SELECT * FROM students WHERE UK_ID = $1",
        [studentId]
    );

    res.json(result.rows);
} catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Database connection failed" });
}
```

If the database query succeeds, Express returns the results as JSON.

If an error occurs, execution enters the `catch` block. The backend logs the error message on the server and returns an HTTP `500 Internal Server Error` response.

The current implementation uses a general error message in its HTTP response rather than exposing the underlying database error to the client.

###### Frontend and Backend Integration Status

The frontend has limited integration with the backend API. The Professor Portal landing page uses `session-history.js` to retrieve saved course sessions through `GET /courses/:course_id/sessions`. However, the professor-side session creation and QR-code generation functions do not submit data to the backend, and the student portal does not submit check-in or attendance-override requests.

Consequently, the frontend's demonstration session IDs and QR-code tokens are not currently connected to the database-generated session IDs or backend attendance-validation process. The student-side success message and reference code are demonstration output only; they do not indicate that an attendance record was saved in PostgreSQL.

The backend API and database operations can be tested independently using an HTTP client such as `curl` or the VS Code REST Client. The repository's `requests.rest` file contains some outdated request bodies, so check them against the current route definitions before using them.

Full end-to-end integration between the frontend and backend remains a separate development task.

### 3.2 Deployment Architecture

The deployed application uses the following architecture:

```text
                    Client Browser
                          |
                          | HTTP
                          | Port 9000
                          |
                 Ubuntu Server (VM)
                          |
                    Docker Engine
                          |
              Docker Compose Network
                    /           \
                   /             \
                  v               v
          Application          Database
           Container           Container
          attendme_app        cs498_postgres
          Node.js/Express     PostgreSQL 16
             Port 9000          Port 5432
                  |                 ^
                  |                 |
                  +-----------------+
                    Internal Docker
                       Network
```

The browser communicates with the Express server through the Ubuntu server's published port 9000 to retrieve the frontend's static files. 

The Express backend communicates with PostgreSQL through the internal Docker network using the database service name db and port 5432.

The database port is not published to the Ubuntu host. External clients therefore access the application through Express rather than connecting directly to PostgreSQL.

This separation provides a clear division of responsibilities:

- The browser interacts with the frontend and application API.
- Express handles HTTP requests and application logic.
- PostgreSQL stores and retrieves application data.
- Docker provides the runtime environments for the application and database.
- Docker Compose coordinates the services and their shared resources.

### 3.3 Docker Fundamentals

Docker is used to package and run the AttendMe application and its database in isolated environments called containers.

The AttendMe deployment uses two containers:

- `attendme_app`: Runs the Node.js/Express application.
- `cs498_postgres`: Runs the PostgreSQL database server.

These containers operate independently but communicate through a shared Docker network managed by Docker Compose.

Several Docker concepts are important to understanding how this deployment works.

**Docker Images**

An image is a packaged template used to create containers. It contains the filesystem, software, dependencies, and configuration required to run a particular application.

For AttendMe, two images are used:

- `node:22-bookworm-slim`: An official Node.js image used as the foundation for the custom AttendMe application image.
- `postgres:16-alpine`: An official PostgreSQL image used to run the database.

The application image is built specifically for AttendMe using the project's Dockerfile. The PostgreSQL image is obtained from the official PostgreSQL image repository rather than built from a custom Dockerfile.

An image is not the same thing as a container. The image is the template, while the container is the actual running instance created from that template.

**Docker Containers**

A container is an isolated runtime environment created from a Docker image.

The AttendMe deployment creates two containers, each responsible for a different part of the application.

| Container | Software | Responsibility |
|---|---|---|
| `attendme_app` | Node.js and Express | Runs the AttendMe application, serves the frontend, and provides the backend API endpoints. |
| `cs498_postgres` | PostgreSQL 16 | Runs the database management system and stores and retrieves application data. |

**Application Container: `attendme_app`**

The `attendme_app` container runs the Node.js/Express application.

Its image is built using the project's Dockerfile, which establishes a Node.js environment, copies the application source code into the image, installs the required dependencies, and defines the application startup command.

When the container starts, Docker executes:

```bash
npm start
```

The `start` script in `package.json` executes `node server.js`, which launches the Express application.

Express listens on port `9000` inside the container and serves the frontend's static files from `frontend/public/`.

The application container is therefore responsible for handling incoming HTTP requests and running the backend application code.

**Database Container: `cs498_postgres`**

The `cs498_postgres` container runs PostgreSQL 16 using the official `postgres:16-alpine` image.

Unlike the application container, this container does not run the AttendMe Node.js application. Its responsibility is to operate the database management system.

PostgreSQL manages the `CS498` database and its tables:

- `students`
- `attendance_sessions`
- `attendance_records`

When the backend needs to retrieve or modify database information, it establishes a connection to PostgreSQL and sends SQL queries.

For example:

```sql
SELECT * FROM students;
```

PostgreSQL executes the query and returns the results to the application.

The database container listens on port `5432` internally. This port is not published to the Ubuntu host because the application communicates with PostgreSQL through the internal Docker network.

**How the Two Containers Work Together**

The application and database containers have separate responsibilities, but they work together to support the AttendMe deployment.

The general communication path is:

1. A user accesses the AttendMe application through a web browser.
2. The browser sends an HTTP request to the Ubuntu server on port `9000`.
3. Docker forwards the request to the `attendme_app` container.
4. Express handles the request and serves the appropriate frontend files or processes an application API request.
5. When backend functionality requires database access, the application connects to PostgreSQL through the Docker network.
6. PostgreSQL processes the database query and returns the results to the application.

The application container and database container are separate environments. The application does not need PostgreSQL installed inside its own container, and the database does not need Node.js or Express installed inside its container.

This separation allows the application and database to be managed independently.

For example, the application container can be rebuilt or recreated without necessarily deleting the database container's persistent data.

**Docker Compose Services**

Docker Compose provides a way to define and manage multiple related containers through a single YAML configuration file.

A Compose service describes how a particular application component should run. Its configuration can specify:

- Which image to use or how to build one.
- The container name.
- Environment variables.
- Port mappings.
- Storage mounts.
- Restart policies.
- Dependencies on other services.

The AttendMe deployment defines two services in `docker-compose.yml`:

- `app`: Defines how the application container is built and run.
- `db`: Defines how the PostgreSQL container is run.

A service is the logical configuration managed by Compose, while a container is the actual running instance created from that configuration.

For example, the database service is defined as:

```yaml
db:
  image: postgres:16-alpine
  container_name: cs498_postgres
```

In this configuration:

- `db` is the Docker Compose service name.
- `postgres:16-alpine` identifies the image used by the service.
- `cs498_postgres` is the name assigned to the actual container.

The application service follows the same distinction:

```yaml
app:
  build: .
  container_name: attendme_app
```

Here, `app` is the service name, while `attendme_app` is the actual container name.

This distinction is important because Docker Compose commands can refer to services by their service names. For example:

```bash
docker compose logs app
docker compose logs db
```

These commands retrieve logs from the containers associated with the `app` and `db` services.

**Container Lifecycle and Persistent Data**

Containers can be started, stopped, restarted, and removed independently of the images used to create them.

Removing a container does not automatically remove its image or any separately managed persistent storage.

This distinction is particularly important for the PostgreSQL container.

The database's persistent files are stored in a Docker named volume called `postgres_data`, rather than relying solely on the container's writable filesystem.

Consequently, removing and recreating `cs498_postgres` does not automatically delete the existing database contents, provided that the `postgres_data` volume is preserved.

The relationship between containers and persistent storage is explained further in Section 3.9.

### 3.4 Application Dockerfile

The application Dockerfile defines how the custom AttendMe image is constructed.

The Dockerfile is located in the root of the repository and contains:

```dockerfile
# Start with an image that already contains Node.js 22
FROM node:22-bookworm-slim

# Set the working directory inside the container
WORKDIR /app

# Copy package files first
COPY package*.json ./

# Install application dependencies
RUN npm ci

# Copy the rest of the application into the container
COPY . .

# Document the port used by the application
EXPOSE 9000

# Start the AttendMe application
CMD ["npm", "start"]
```

Each instruction contributes to the construction or startup of the application container.

**FROM**

```dockerfile
FROM node:22-bookworm-slim
```

`FROM` specifies the base image used to construct the new image.

The `node:22-bookworm-slim` image provides an existing Linux environment with Node.js 22 and npm installed.

Using this image avoids having to manually install Node.js and npm inside a custom Linux image.

The `bookworm-slim` designation identifies a slim Debian-based image, which provides a smaller base environment than a full Debian image.

**WORKDIR**

```dockerfile
WORKDIR /app
```

`WORKDIR` establishes the working directory inside the image.

Subsequent Dockerfile instructions that use relative paths operate from this directory unless another working directory is specified.

If `/app` does not already exist, Docker creates it.

This is a directory inside the container's filesystem, not a directory on the Ubuntu host.

**COPY package*.json ./**

```dockerfile
COPY package*.json ./
```

`COPY` transfers files from the Docker build context into the image.

The first argument specifies the source files, while the second argument specifies their destination.

In this instruction:

- `package*.json` matches package-related JSON files, including `package.json` and `package-lock.json`.
- `./` represents the current working directory inside the image, which is `/app`.

These files are copied separately from the rest of the application because they define the application's dependencies.

**RUN npm ci**

```dockerfile
RUN npm ci
```

`RUN` executes a command during the image build process.

The `npm ci` command installs the application's dependencies using the versions recorded in `package-lock.json`.

Unlike a typical `npm install`, `npm ci` is designed for clean, reproducible dependency installation. It uses the lock file to install the specified dependency tree rather than resolving a new dependency tree during each build.

This requires a valid `package-lock.json` that is synchronized with `package.json`.

Because the dependency files are copied before the rest of the source code, Docker can reuse the dependency-installation build layer when application source files change but the dependency files remain unchanged.

For example, modifying `server.js` does not necessarily require npm to reinstall the application's dependencies.

If `package.json` or `package-lock.json` changes, Docker must rebuild the dependency-installation layer.

**COPY . .**

```dockerfile
COPY . .
```

This instruction copies the remaining files from the Docker build context into the image's current working directory.

The two periods have different meanings:

- The first `.` represents the build context on the Ubuntu host.
- The second `.` represents the current working directory inside the image (`/app`).

The build context is the directory made available to Docker during the image build. In this deployment, the Compose configuration uses `build: .`, so the repository root is the build context.

The `.dockerignore` file determines which files and directories are excluded from that context.

**EXPOSE 9000**

```dockerfile
EXPOSE 9000
```

`EXPOSE` documents the port that the application uses inside the container.

AttendMe's Express server listens on port `9000`, so this instruction documents that port.

Importantly, `EXPOSE` does not publish the port to the Ubuntu host. Publishing is configured separately through Docker Compose using the `ports` directive.

**CMD ["npm", "start"]**

```dockerfile
CMD ["npm", "start"]
```

`CMD` specifies the default command executed when a container is started from the image.

In this case, Docker runs `npm start`.

The `start` script is defined in `package.json`:

```json
"scripts": {
    "start": "node server.js",
    "test": "echo \"Error: no test specified\" && exit 1"
}
```

Consequently, the startup sequence is:

1. Docker starts the application container.
2. The container executes `npm start`.
3. npm executes `node server.js`.
4. Node.js launches the Express application.
5. Express begins listening on port `9000`.

The `CMD` instruction does not execute during the image build. It executes when a container is started.

### 3.5 Docker Build Context and .dockerignore

When Docker builds an image, it receives a build context containing the files available to the Dockerfile's `COPY` instructions.

For AttendMe, the build context is the repository root because the Compose configuration specifies:

```yaml
app:
  build: .
```

Sending unnecessary files into the build context can increase build time, consume resources, and unintentionally include sensitive information.

The `.dockerignore` file prevents selected files and directories from being included in the build context.

The current `.dockerignore` contains:

```text
.env
.git
node_modules
npm-debug.log*
```

Each entry serves a specific purpose:

| Entry | Purpose |
|---|---|
| `.env` | Excludes database credentials and other environment-specific configuration. |
| `.git` | Excludes Git repository metadata and history. |
| `node_modules` | Excludes locally installed dependencies, which are installed inside the image using `npm ci`. |
| `npm-debug.log*` | Excludes npm debug logs. |

The `.dockerignore` file is similar in concept to `.gitignore`, but the two files control different processes.

- `.gitignore` determines which files Git should ignore.
- `.dockerignore` determines which files Docker should exclude from the build context.

Both are necessary because ignoring a file in Git does not automatically exclude it from a Docker build.

### 3.6 Environment Variables and .env

The application and database require configuration values to communicate with each other.

Rather than hardcoding database credentials and connection settings into application source code or the Dockerfile, AttendMe uses environment variables.

Environment variables are configuration values made available to running processes through their environment.

The project's `.env` file contains:

```text
DB_USER=postgres
DB_HOST=db
DB_DATABASE=CS498
DB_PASSWORD=<your-generated-password>
DB_PORT=5432
```

The password shown above is a placeholder. Each deployment must provide its own database password.

The variables serve the following purposes:

| Variable | Description |
|---|---|
| `DB_USER` | PostgreSQL username used by the application. |
| `DB_HOST` | Hostname used by the application to locate PostgreSQL. |
| `DB_DATABASE` | Name of the database used by AttendMe. |
| `DB_PASSWORD` | Password used to authenticate with PostgreSQL. |
| `DB_PORT` | Port on which PostgreSQL listens. |

**How Node.js Accesses Environment Variables**

The `db.js` module uses the `dotenv` package:

```javascript
require('dotenv').config();
```

The `dotenv` package reads the `.env` file and makes its values available through Node.js's `process.env` object.

The PostgreSQL connection pool then uses these values:

```javascript
const pool = new Pool({
    "host": process.env.DB_HOST,
    "port": process.env.DB_PORT,
    "user": process.env.DB_USER,
    "password": process.env.DB_PASSWORD,
    "database": process.env.DB_DATABASE,
    "max": 20,
    "idleTimeoutMillis": 30000,
});
```

For example, `process.env.DB_HOST` retrieves the value assigned to `DB_HOST`.

This allows the application to use different database credentials or connection settings without modifying its source code.

**How Docker Compose Uses .env**

Docker Compose also reads the project's `.env` file when processing its configuration.

For example:

```yaml
POSTGRES_USER: ${DB_USER}
POSTGRES_PASSWORD: ${DB_PASSWORD}
POSTGRES_DB: ${DB_DATABASE}
```

The `${...}` syntax tells Compose to substitute the corresponding values from its environment, including values loaded from the project `.env` file.

This is called variable interpolation.

The Compose configuration also contains:

```yaml
env_file:
  - .env
```

This instructs Compose to pass the variables defined in `.env` into the container's environment.

These are related but distinct mechanisms:

- Compose variable interpolation supplies values when Compose processes its YAML configuration.
- `env_file` supplies variables to the container when it is created.
- `dotenv` reads a file from within the Node.js application's runtime environment.
- `process.env` provides Node.js access to environment variables.

In the AttendMe deployment, Compose supplies the environment variables to the application container. Consequently, the application can access them through `process.env`.

The `dotenv` package remains in the application because it is part of the existing backend configuration and can also support local development environments where variables are loaded from a file.

**Database Hostname**

The value of `DB_HOST` is:

```text
DB_HOST=db
```

This is important because the application and PostgreSQL run in separate containers.

Inside the application container, `localhost` refers to the application container itself, not the PostgreSQL container.

Docker Compose creates an internal network and provides service-name resolution through its internal DNS.

Because the database service is named `db`, the application can use `db` as the database hostname.

**Credential Protection**

The `.env` file contains sensitive configuration and must not be committed to the Git repository.

The repository's `.gitignore` contains:

```text
.env
node_modules/
npm-debug.log*
```

The `.env` file was previously tracked by Git, so it was removed from the Git index while preserving the local file:

```bash
git rm --cached .env
```

The `--cached` option removes the file from Git's index without deleting the local copy.

The `.gitignore` entry prevents Git from tracking it again through ordinary additions.

Removing a file from the current Git index does not remove its contents from previous Git commits. If a real credential was pushed to a repository, that credential should be treated as exposed and rotated.

For a fresh deployment, the operator must create a local `.env` file with the required variables before starting the services.

The actual password must never be included in the README, Dockerfile, or committed configuration files.

**Environment Configuration Template (`.env.example`)**

The repository includes a file named `.env.example`. This file serves as a template containing the environment variables required by AttendMe.

Unlike `.env`, `.env.example` does not contain actual credentials. Its database password is a placeholder that must be replaced by each developer.

The template is committed to Git so that anyone cloning the repository receives the configuration structure without receiving another developer's private credentials.

Each developer creates their own local `.env` file by copying the template:

```bash
cp .env.example .env
```

They then edit `.env` and replace the placeholder password with their own database password.

**Independent Development Environments**

Each developer runs their own independent AttendMe application and PostgreSQL database instance.

Although developers use the same database configuration structure and initialization SQL file, their database contents are separate.

For example:

- Each developer has their own PostgreSQL container.
- Each developer has their own `CS498` database.
- Each database starts with the same table structure defined in `database/init.sql`.
- Changes to one developer's database do not automatically affect another developer's database.

Developers can therefore use the same PostgreSQL username, such as `postgres`, while configuring different passwords for their respective database instances.

The `.env.example` file provides a consistent starting point, while each developer's `.env` file supplies their local configuration and credentials.

### 3.7 Docker Compose Configuration

Docker Compose manages the AttendMe application and database services through the `docker-compose.yml` file located in the repository root.

The current configuration is:

```yaml
services:
  db:
    image: postgres:16-alpine
    container_name: cs498_postgres
    restart: unless-stopped
    env_file:
      - .env
    environment:
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ${DB_DATABASE}
    volumes:
      - ./database/init.sql:/docker-entrypoint-initdb.d/init.sql
      - postgres_data:/var/lib/postgresql/data

  app:
    build: .
    container_name: attendme_app
    restart: unless-stopped
    env_file:
      - .env
    ports:
      - "9000:9000"
    depends_on:
      - db

volumes:
  postgres_data:
```

The configuration defines two services: `db` and `app`.

**Services**

The `services` section defines the individual components managed by Docker Compose.

Each service has its own configuration and creates a corresponding container.

**Database Service**

```yaml
db:
  image: postgres:16-alpine
```

The database service uses the official PostgreSQL 16 Alpine image.

The `image` directive tells Compose which existing image to use. Docker downloads the image if it is not already available locally.

This differs from the application service, which uses `build: .` to construct a custom image from the project's Dockerfile.

```yaml
container_name: cs498_postgres
```

This assigns the database container a specific name.

Without an explicit container name, Compose normally generates one based on the project, service, and instance number.

```yaml
restart: unless-stopped
```

This configures the container's restart policy.

The `unless-stopped` policy instructs Docker to restart the container when it exits unexpectedly or when Docker restarts, unless the container has been explicitly stopped.

This helps the services remain available without requiring an administrator to manually restart them after every host restart.

```yaml
env_file:
  - .env
```

This passes the variables in the `.env` file into the database container's environment.

```yaml
environment:
  POSTGRES_USER: ${DB_USER}
  POSTGRES_PASSWORD: ${DB_PASSWORD}
  POSTGRES_DB: ${DB_DATABASE}
```

The PostgreSQL official image recognizes these environment variables during database initialization.

- `POSTGRES_USER` specifies the initial PostgreSQL user.
- `POSTGRES_PASSWORD` specifies that user's password.
- `POSTGRES_DB` specifies the initial database to create.

Compose substitutes the values using the project's environment configuration.

**Application Service**

```yaml
app:
  build: .
```

The application service uses `build: .` instead of `image:` because AttendMe requires its own custom image.

The period specifies the repository root as the Docker build context. Docker looks for the Dockerfile there and executes its instructions to construct the application image.

```yaml
container_name: attendme_app
```

This assigns a fixed name to the application container.

```yaml
restart: unless-stopped
```

This configures the same restart policy used by the database service.

```yaml
env_file:
  - .env
```

This supplies the database connection variables to the Node.js application.

The application uses these values through `process.env` when establishing its PostgreSQL connection pool.

```yaml
ports:
  - "9000:9000"
```

This publishes the application container's port to the Ubuntu host.

The format is:

```text
HOST_PORT:CONTAINER_PORT
```

Therefore:

- The first `9000` is the port exposed on the Ubuntu host.
- The second `9000` is the port used by Express inside the application container.

This allows clients to access the application through the Ubuntu server's IP address and port 9000.

```yaml
depends_on:
  - db
```

This establishes a startup dependency between the application and database services.

Compose starts the database service before starting the application service.

However, basic `depends_on` controls startup ordering only. It does not guarantee that PostgreSQL has completed initialization or is ready to accept connections before the application starts.

A database health check and readiness condition could be added in a future deployment improvement if startup timing becomes a problem.

**Named Volume Declaration**

```yaml
volumes:
  postgres_data:
```

This declares a named Docker volume called `postgres_data`.

The volume is used by the database service to persist PostgreSQL's data independently of the database container's lifecycle.

The distinction between named volumes and bind mounts is explained in Section 3.9.

### 3.8 Docker Networking and Port Mapping

Docker Compose creates a default network for the project when the services are started.

In the AttendMe deployment, Compose created:

```text
attendance-project_default
```

Both the application and database containers are connected to this network.

This allows the containers to communicate with each other without requiring manually assigned IP addresses.

**Internal Service Discovery**

Docker Compose provides internal DNS resolution for services on the same network.

The database service is named:

```yaml
db:
```

Consequently, the application can reach PostgreSQL using:

```text
db:5432
```

Docker resolves the service name `db` to the current IP address of the database container.

This is preferable to manually configuring a container IP because container IP addresses can change when containers are recreated.

The application therefore uses:

```text
DB_HOST=db
DB_PORT=5432
```

The internal communication path is:

```text
AttendMe Application Container
             |
             | DNS lookup for "db"
             |
       Docker DNS
             |
             v
      PostgreSQL Container
             |
          Port 5432
```

**Host-to-Container Port Mapping**

The application service publishes:

```yaml
ports:
  - "9000:9000"
```

This creates a path from the Ubuntu host to the application container:

```text
External Client
      |
      | HTTP request
      v
Ubuntu Server:9000
      |
      | Docker port forwarding
      v
Application Container:9000
      |
      v
Express Server
```

The current deployment reports the following mapping:

```text
0.0.0.0:9000->9000/tcp
```

The `0.0.0.0` address indicates that Docker publishes the port on all IPv4 network interfaces of the host.

This makes the application reachable through the server's network interfaces, subject to firewall rules and network accessibility.

The application can therefore be accessed using:

```text
http://<UBUNTU_SERVER_IP>:9000
```

**Why PostgreSQL's Port Is Not Published**

The database service does not contain a `ports` directive.

This is intentional.

The application communicates with PostgreSQL through the internal Docker network, so publishing port 5432 to the Ubuntu host is unnecessary for normal application operation.

Keeping the database port unpublished reduces unnecessary external exposure.

The database remains accessible to other containers connected to the appropriate Docker network.

**EXPOSE Versus ports**

These two Docker configuration mechanisms serve different purposes:

- `EXPOSE 9000` in the Dockerfile documents the port used by the application inside the container.
- `ports: "9000:9000"` in Docker Compose publishes that port to the host.

Using `EXPOSE` alone does not make the application accessible from outside the container.

### 3.9 Storage, Volumes, and Database Initialization

Containers have their own filesystem environments. However, data stored only inside a container's writable filesystem is not a reliable way to preserve application data across container removal and recreation.

Docker provides storage mounts to allow data to exist independently of a container.

AttendMe uses two different types of mounts:

- A bind mount for the database initialization SQL file.
- A named volume for PostgreSQL's persistent database files.

**Bind Mounts**

A bind mount maps a specific path on the host filesystem into a container.

The database service contains:

```yaml
volumes:
  - ./database/init.sql:/docker-entrypoint-initdb.d/init.sql
```

The format is:

```text
HOST_PATH:CONTAINER_PATH
```

In this example:

| Location | Description |
|---|---|
| `./database/init.sql` | SQL file located in the repository on the Ubuntu host. |
| `/docker-entrypoint-initdb.d/init.sql` | Location inside the PostgreSQL container where initialization scripts are placed. |

The relative host path begins from the project directory.

This allows the PostgreSQL container to access the SQL file maintained in the Git repository without copying it into the PostgreSQL image.

A bind mount is appropriate here because the source file is part of the project and is managed directly by the project developers.

Changes made to the host file are reflected in the mounted file inside the container.

However, changing the file does not automatically cause PostgreSQL to execute it again.

**Named Volumes**

The database service also contains:

```yaml
- postgres_data:/var/lib/postgresql/data
```

This maps a named Docker volume called `postgres_data` to PostgreSQL's data directory inside the container.

Unlike a bind mount, a named volume does not require the operator to specify a particular host filesystem directory.

Docker manages the volume's underlying storage location.

The volume is declared at the top level of the Compose configuration:

```yaml
volumes:
  postgres_data:
```

Docker creates the volume if it does not already exist.

The named volume stores PostgreSQL's database files independently of the container.

This means that removing and recreating the database container does not automatically delete the database contents.

The two mount types are used for different purposes:

| Feature | Bind Mount | Named Volume |
|---|---|---|
| Host source | Explicit filesystem path | Docker-managed volume |
| Example | `./database/init.sql` | `postgres_data` |
| Management | Project operator manages the host path | Docker manages the underlying storage |
| Typical use here | Project initialization SQL file | PostgreSQL database files |

Both types of mounts can provide data persistence, but named volumes are generally convenient for database storage because Docker manages their location and lifecycle.

**PostgreSQL Initialization Scripts**

The PostgreSQL official image supports automatic database initialization through the following directory:

```text
/docker-entrypoint-initdb.d/
```

During initial database setup, the image's entrypoint checks this directory and executes supported initialization scripts.

AttendMe mounts its SQL file into this directory:

```text
/docker-entrypoint-initdb.d/init.sql
```

The initialization file creates the application's tables.

During the first deployment, the PostgreSQL logs reported:

```text
running /docker-entrypoint-initdb.d/init.sql
CREATE TABLE
CREATE TABLE
CREATE TABLE
```

This confirms that the initialization script executed and created the three tables:

- `students`
- `attendance_sessions`
- `attendance_records`

**Important:** The initialization script creates the database tables, but it does not populate them with student records. The database starts with an empty set of tables. Student records must be added separately through the application or another database-management method.

**Important: Initialization Runs Only Once**

The PostgreSQL initialization scripts are executed when the database data directory is initialized for the first time.

If the named volume already contains an initialized database, PostgreSQL does not automatically rerun the scripts on subsequent container starts.

For example, restarting the database container does not recreate the tables or reapply `init.sql`.

This behavior is important when modifying the initialization SQL file.

Changes to `init.sql` will not automatically alter an existing database. Existing databases must be updated using appropriate SQL migrations or other database administration procedures.

**Data Persistence and Volume Removal**

The named volume remains available when containers are stopped or removed using:

```bash
docker compose down
```

However, the following command also removes the Compose-managed named volumes:

```bash
docker compose down -v
```

This can permanently delete the PostgreSQL data stored in `postgres_data`.

The `-v` option should therefore be used carefully and only when intentionally removing persistent database data.

For normal shutdown and redeployment, use `docker compose down` without `-v`.

**Understanding Container Removal Versus Volume Removal**

The PostgreSQL container and its named volume have separate lifecycles.

The `cs498_postgres` container provides the runtime environment for PostgreSQL, while `postgres_data` stores the actual database files.

This is similar to a computer and its hard drive: removing the computer does not necessarily destroy the information stored on a separate drive.

The following commands demonstrate the distinction:

**Stopping and removing containers while preserving database data**

```bash
docker compose down
```

This command:

- Stops the application and database containers.
- Removes the Compose-managed containers.
- Removes the default Compose network.
- Preserves the named `postgres_data` volume.

The containers can subsequently be recreated using:

```bash
docker compose up -d
```

When the new PostgreSQL container starts, it reconnects to the existing `postgres_data` volume. The previously stored database contents remain available.

**Removing containers and their persistent database data**

```bash
docker compose down -v
```

The `-v` option instructs Docker Compose to remove the Compose-managed named volumes in addition to the containers and network.

In AttendMe, this removes `postgres_data` and permanently deletes the PostgreSQL database files stored in that volume.

When the deployment is started again, Docker creates a new empty named volume. PostgreSQL initializes a new database and executes the mounted `init.sql` script because the database data directory has not previously been initialized.

**Important distinction:** The bind mount for `./database/init.sql` is not deleted by `docker compose down -v`. The SQL file remains in the project directory on the Ubuntu host. The command removes the named volume, not the original initialization file.

### 3.10 Container Administration and Troubleshooting

Docker Compose provides several commands for inspecting and managing the deployed services.

**Viewing Running Containers**

```bash
docker compose ps
```

Displays the services, their containers, status, and published ports.

**Viewing Application Logs**

```bash
docker compose logs app
```

Displays logs generated by the AttendMe application.

**Viewing Database Logs**

```bash
docker compose logs db
```

Displays PostgreSQL startup, initialization, and database logs.

**Following Logs in Real Time**

```bash
docker compose logs -f
```

The `-f` option follows the logs as new output is generated.

This is useful when troubleshooting application requests or database connection problems.

Use `Ctrl+C` to stop following the output. This does not stop the containers.

**Opening a Shell Inside a Container**

```bash
docker compose exec app sh
```

Opens a shell inside the running application container.

Similarly:

```bash
docker compose exec db sh
```

Opens a shell inside the database container.

These commands are useful for inspecting the container environment and diagnosing issues from within the container.

**Restarting Services**

```bash
docker compose restart
```

Restarts the running services without removing their containers or named volumes.

**Stopping the Deployment**

```bash
docker compose down
```

Stops and removes the Compose-managed containers and default network.

The named PostgreSQL volume is preserved.

The deployment can subsequently be started again using:

```bash
docker compose up -d
```

**Rebuilding the Application Image**

If application source code or dependencies change, rebuild the application image:

```bash
docker compose build app
```

Then recreate the application container using:

```bash
docker compose up -d
```

Docker can reuse cached build layers when their inputs have not changed, reducing unnecessary work during subsequent builds.

**Completely Resetting and Rebuilding the Deployment**

Sometimes it is useful to remove the existing containers and database volume and perform a completely fresh deployment.

The following command removes the Compose-managed containers, named volumes, locally built images, and orphaned containers:

```bash
docker compose down --volumes --rmi local --remove-orphans
```

The options perform the following operations:

| Option | Purpose |
|---|---|
| `down` | Stops and removes the Compose-managed containers and default network. |
| `--volumes` | Removes Compose-managed named volumes, including `postgres_data`. |
| `--rmi local` | Removes locally built service images. |
| `--remove-orphans` | Removes containers associated with the project that are not defined in the current Compose configuration. |

**Warning:** Removing `postgres_data` permanently deletes the existing database contents. This procedure should only be used when intentionally resetting the database.

The bind-mounted initialization file `./database/init.sql` remains on the Ubuntu host and is not deleted.

After removing the existing deployment, the application can be rebuilt and started using:

```bash
docker compose up -d --build
```

Docker rebuilds the application image, creates new containers, and starts the services.

Because the previous PostgreSQL volume was removed, Docker creates a new empty volume. PostgreSQL then performs its initial database setup and executes `database/init.sql` through the configured bind mount.

The deployment can be checked using:

```bash
docker compose ps
```

Application and database logs can be inspected using:

```bash
docker compose logs --tail=30
```

The database tables can be verified using:

```bash
docker compose exec db psql -U postgres -d CS498 -c "\dt"
```

This procedure produces a fresh deployment with newly initialized database tables.

**Docker Socket Permissions**

Docker commands communicate with the Docker daemon through its Unix socket:

```text
/var/run/docker.sock
```

On the deployment server, the socket is owned by `root` and the `docker` group.

A user who is not a member of that group may receive a permission-denied error when running Docker commands without elevated privileges.

One option is to prefix commands with `sudo`.

Alternatively, an administrator can add the deployment user to the Docker group:

```bash
sudo usermod -aG docker <USERNAME>
```

The user must start a new login session before the updated group membership becomes active.

Membership in the Docker group effectively grants root-level control over the host because the Docker daemon can create containers with extensive access to the host system.

This should be considered a security decision rather than merely a convenience setting.

**Common Troubleshooting Areas**

| Problem | Possible cause | Useful diagnostic |
|---|---|---|
| Docker permission denied | User lacks permission to access the Docker socket | `groups` and `ls -l /var/run/docker.sock` |
| Application container exits | Startup command or application error | `docker compose logs app` |
| Database container exits | PostgreSQL configuration or initialization failure | `docker compose logs db` |
| Application cannot connect to PostgreSQL | Incorrect credentials, hostname, or database settings | Inspect `.env` without exposing the password and review both service logs |
| Database tables are missing | Initialization script did not execute or the database was already initialized | `docker compose logs db` and `psql` |
| Application is inaccessible externally | Incorrect port mapping, firewall rules, or network connectivity | `docker compose ps` and test connectivity to port 9000 |
| Changes to `init.sql` do not affect existing tables | PostgreSQL has already initialized its data directory | Use appropriate SQL migrations or database administration procedures |

**Database Data Protection**

The `postgres_data` volume contains persistent application data.

Removing the database container does not automatically remove this volume.

However, deleting the volume can permanently destroy the database contents.

In particular:

```bash
docker compose down -v
```

removes the named volumes associated with the Compose project.

This command should not be used during ordinary deployment maintenance unless the database data is intentionally being discarded.

Production or long-term deployments should also implement a database backup and recovery procedure rather than relying solely on Docker volume persistence.
