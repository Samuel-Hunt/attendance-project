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

**Deployment Status:** The Docker Compose configuration has been implemented and tested on Ubuntu. The application and PostgreSQL database run as separate services managed by Docker Compose.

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

## 3. Deployment and Infrastructure

This section documents how the AttendMe application is packaged, configured, and deployed on an Ubuntu server using Docker and Docker Compose.

The deployment consists of two primary services:

- **Application service:** Runs the Node.js/Express backend and serves the frontend.
- **Database service:** Runs PostgreSQL and stores application data.

Docker provides an isolated environment for each service, while Docker Compose manages their configuration, networking, storage, and lifecycle.

The objective is to provide a reproducible deployment that can be established on another Ubuntu server without manually installing Node.js, npm, or PostgreSQL on the host operating system.

### 3.1 Deployment Architecture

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

The browser communicates with the application through the Ubuntu server's published port 9000. The Express backend communicates with PostgreSQL through the internal Docker network using the database service name `db` and port `5432`.

The database port is not published to the Ubuntu host. External clients therefore access the application through Express rather than connecting directly to PostgreSQL.

This separation provides a clear division of responsibilities:

- The browser interacts with the frontend and application API.
- Express handles HTTP requests and application logic.
- PostgreSQL stores and retrieves application data.
- Docker provides the runtime environments for the application and database.
- Docker Compose coordinates the services and their shared resources.

### 3.2 Docker Fundamentals

Docker is used to package and run the AttendMe application and its database in isolated environments called containers.

Several Docker concepts are important to understanding the deployment.

**Docker Images**

An image is a packaged template used to create containers. It contains the filesystem, software, dependencies, and configuration required to run a particular application.

For AttendMe, two images are used:

- `node:22-bookworm-slim`: An official Node.js image used as the foundation for the application image.
- `postgres:16-alpine`: An official PostgreSQL image used to run the database.

The application image is built specifically for AttendMe using the project's Dockerfile. The PostgreSQL image is obtained from the official PostgreSQL image repository rather than built from a custom Dockerfile.

**Docker Containers**

A container is a running instance of an image.

The AttendMe deployment creates two containers:

- `attendme_app`: Runs the Node.js/Express application.
- `cs498_postgres`: Runs the PostgreSQL database server.

Containers provide isolated runtime environments, allowing the application and database to operate independently while communicating over a shared Docker network.

A container can be stopped, restarted, or removed without necessarily removing the image or persistent data associated with it.

**Docker Compose Services**

Docker Compose provides a way to define and manage multiple related containers through a single YAML configuration file.

A Compose service describes how a particular application component should run. Its configuration can specify:

- Which image to use or how to build one.
- Environment variables.
- Port mappings.
- Storage mounts.
- Restart policies.
- Dependencies on other services.

The AttendMe deployment defines two services: `app` and `db`.

A service is the logical configuration managed by Compose, while a container is the actual running instance created from that configuration.

### 3.3 Application Dockerfile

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

### 3.4 Docker Build Context and .dockerignore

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

### 3.5 Environment Variables and .env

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

### 3.6 Docker Compose Configuration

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

The distinction between named volumes and bind mounts is explained in Section 3.8.

### 3.7 Docker Networking and Port Mapping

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

### 3.8 Storage, Volumes, and Database Initialization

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

### 3.9 Deployment Procedure

The following procedure describes how to deploy AttendMe on a fresh Ubuntu server.

**Prerequisites**

The server should have:

- A supported Ubuntu installation.
- Docker Engine installed and running.
- Docker Compose available through the Docker CLI.
- Git installed.
- Access to the private AttendMe repository.
- Network access to retrieve the required Docker images.

The deployment documented here was tested on Ubuntu 26.04.1 LTS with Docker Engine 29.8.1 and Docker Compose 5.5.1.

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

The application's availability depends on the server's network connectivity and firewall configuration.

### 3.10 Deployment Verification and Testing

After deployment, several checks can be performed to confirm that the containers started successfully, PostgreSQL initialized correctly, and the application can communicate with the database.

**Checking Application Logs**

Run:

```bash
docker compose logs app
```

The application logs should contain:

```text
Server is running on port 9000
```

This confirms that the container executed the npm startup script and launched the Express application.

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

The application can also be tested using `curl`, which sends HTTP requests directly to the server.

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

### 3.11 Container Administration and Troubleshooting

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
