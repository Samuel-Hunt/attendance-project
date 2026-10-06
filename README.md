# I. WEB DEVELOPMENT FUNDAMENTALS

Before we begin this project, we need to understand the fundamentals of web development; namely:

1. **What is a webpage/web application?**
2. **How does a web server “serve” that webpage, and what technologies are involved?**

---

# What is a Web Application?

## 1. HTML

When you visit a website, your computer is doing roughly this:

```text
Your Browser
     │
     │ "Give me this webpage"
     ▼
  Internet
     │
     ▼
Someone else's Computer
     │
     │ "Here is the webpage"
     ▼
Returned to Your Browser
```

But what exactly is a **"webpage"**?

**HTML** is the basic structure and content of a webpage. A very basic example might look like this:

```html
<h1>Canvas Attendance</h1>

<p>Enter your attendance code:</p>

<input>

<button>Submit</button>
```

This tells the browser:

* Put a large heading here.
* Put some text here.
* Put an input box here.
* Put a button here.

The browser reads the HTML and turns it into an actual webpage.

```text
HTML
  │
  ▼
Browser
  │
  ▼
Webpage
```

This is why we need an **`index.html`** file in our GitHub repository.

---

## 2. CSS

HTML gives us the basic structure, but we need a way to control how that structure **looks**.

This is where **CSS** comes in.

For example, let's look at the HTML submit button again:

```html
<button>Submit</button>
```

CSS can tell the browser to make the button:

* Blue
* 200px wide
* Rounded
* Centered

So essentially:

> **HTML dictates what is on the page; CSS controls how it looks.**

This is why we need a **`style.css`** file in our GitHub repository.

---

## 3. JavaScript

Because most webpages are interactive, browsers must be able to run **JavaScript** so the client can interact with the webpage.

For example, JavaScript could detect when the student clicks the **Submit** button and send their attendance code to our server.

The whole webpage architecture is starting to come together:

```text
HTML
 │
 └── Build the webpage
       │
       ▼
CSS
 │
 └── Control how it looks
       │
       ▼
JavaScript
 │
 └── Make it interactive
```

This is why we need a **`script.js`** file in the GitHub repository.

---

# How Does a Web Server "Serve" That Webpage?

First, we have to understand that the client (more specifically, the client's browser) should **not be trusted to perform operations that require security or authority**.

Let's see an example of this:

```text
┌────────────────────────────┐
│      Canvas Attendance     │
│                            │
│      Code: [ ABC123 ]      │
│                            │
│          [ Submit ]        │
└────────────────────────────┘
```

Let's say the student enters `ABC123`.

But should the client's browser be allowed to directly access our server's database?

**Absolutely not.**

If this were the case, then the student could inspect **and modify** the JavaScript running in their browser.

The browser is controlled by the user, so it should not be trusted with sensitive application logic, database access, or credentials.

We therefore need another computer/program that acts as the trusted middleman: the **web server**.

Essentially:

> **The browser asks, but the server decides what to do.**

```text
Browser
   │
   │ "Here is attendance code ABC123"
   ▼
SERVER
   │
   ├── Validate the request
   ├── Check authentication
   ├── Check attendance code
   ├── Talk to database
   ├── Talk to Canvas
   └── Record attendance
```

Let's say we write the backend of the server in JavaScript. We might have something like:

```javascript
if (attendanceCodeIsValid) {
    recordAttendance();
}
```

But something has to actually **execute that JavaScript** on the server.

That's what **Node.js** is:

> **Node.js is a program that allows JavaScript code to be executed outside of a web browser.**

Now the architecture is starting to make more sense:

```text
                         INTERNET
                             │
              ┌──────────────┴──────────────┐
              │                             │
              ▼                             ▼
       Student Browser                 Your Server
              │                             │
              │ JavaScript                  │ Node.js
              │ runs here                   │ runs here
              │                             │
              ▼                             ▼
          Frontend                       Backend
```

That's why we need a **`server.js`** file in our GitHub repository.

`server.js` is simply our application code—the JavaScript that Node.js executes.

---

# Express

For our Node.js program to actually behave like a web server, it needs to do things like:

* Listen for HTTP requests
* Determine what URL the client requested
* Determine what HTTP method was used
* Execute the appropriate application logic
* Send a response back to the client

Node.js provides the ability to create a web server, but doing all of this directly with Node's built-in functionality can involve a lot of repetitive code.

We therefore use a **web framework** to make this easier.

This is what **Express** is.

> **Express is a web framework for Node.js that provides tools for building web servers and handling HTTP requests and responses.**

Conceptually:

```text
Node.js
(runs JavaScript)
      │
      ▼
server.js
(our JavaScript code)
      │
      │ imports / uses
      ▼
Express
(web framework)
```

Express is **not** a replacement for Node.js.

Instead:

* **Node.js** executes our JavaScript.
* **Express** is a framework that our JavaScript uses to build the web server.
* **`server.js`** is our own JavaScript application code.

---

# Docker

Eventually, we'll run our Node.js/Express application inside a Docker container.

Conceptually, the container will contain:

```text
NODE.JS / EXPRESS CONTAINER
────────────────────────────────

├── Node.js
│
├── Express
│
├── package.json
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
└── server.js
```

The **Docker image** gives us Node.js.

During the Docker image build, **npm** (Node's package manager) installs the project's dependencies, including Express.

Our `package.json` tells npm which dependencies the project needs.

The resulting container therefore contains the software needed to run our application:

```text
Docker Container
      │
```

# II. PROJECT ORCHESTRATION

Now that we understand the basic technologies involved in a web application, we can start putting them together into **our actual project**.

Our application has three main logical components:

```text
┌──────────────────┐
│     FRONTEND     │
│                  │
│    HTML/CSS/JS   │
└────────┬─────────┘
         │
         │ HTTP requests
         ▼
┌──────────────────┐
│      BACKEND     │
│                  │
│   Node.js/Express│
└────────┬─────────┘
         │
         │ Database queries
         ▼
┌──────────────────┐
│     DATABASE     │
│                  │
│    PostgreSQL    │
└──────────────────┘
```

The important idea is that these components have **different responsibilities**.

* The **frontend** is what the student interacts with.
* The **backend** contains the application's logic and makes decisions.
* The **database** stores the application's persistent data.

The frontend should not communicate directly with the database. The backend acts as the middleman.

---

# 1. Docker Containers

We will use Docker to run the different programs our application needs.

There will be **two Docker containers**:

```text
┌──────────────────────────────┐
│       Node / Express         │
│                              │
│  ├── HTML                    │
│  ├── CSS                     │
│  ├── Frontend JavaScript     │
│  └── Backend JavaScript      │
│                              │
└──────────────┬───────────────┘
               │
               │ SQL
               ▼
┌──────────────────────────────┐
│          PostgreSQL          │
│                              │
│  ├── Students                │
│  ├── Attendance sessions     │
│  ├── Attendance records      │
│  └── etc.                    │
│                              │
└──────────────────────────────┘
```

### Container 1: Node.js / Express

This container runs our web application.

It contains:

* Node.js
* Express
* Our frontend files
* Our backend JavaScript
* `package.json`
* The project's other Node.js dependencies

### Container 2: PostgreSQL

This container runs our database.

It contains the data our application needs to store, such as:

* Students
* Attendance sessions
* Attendance records
* Other application data

Why separate the database into its own container?

Because **PostgreSQL and Node.js are completely different programs with different responsibilities**:

```text
Node.js
   │
   └── Executes JavaScript

PostgreSQL
   │
   └── Stores and retrieves data
```

Docker Compose will eventually be used to start and connect these containers together.

For now, however, we need to understand **how the components communicate**.

---

# 2. HTTP: How the Browser and Server Communicate

We already know that the browser asks the server for a webpage.

But how does it actually ask?

The answer is **HTTP**.

> **HTTP (Hypertext Transfer Protocol) is the protocol that defines how clients and servers communicate.**

Conceptually:

```text
Browser
   │
   │ HTTP request
   ▼
Express / Node.js
   │
   │ HTTP response
   ▼
Browser
```

The browser sends an **HTTP request** to the server.

The server processes that request and sends back an **HTTP response**.

This is the basic communication pattern that our entire web application is built around.

---

# 3. HTTP Requests

Suppose a student visits our website:

```text
http://attendance.example.com/
```

The browser needs to request the webpage from our server.

Conceptually, the browser is saying:

> "Hey server, give me `/`."

This is an HTTP **GET request**.

For example, Express could handle that request with:

```javascript
app.get("/", (req, res) => {
    res.send("Hello!");
});
```

The important idea is:

```text
GET /
  │
  ▼
Express
  │
  ▼
Run the appropriate function
  │
  ▼
Send a response
```

The `/` is called the **path** or **route**.

The `GET` tells the server **what kind of request** the browser is making.

---

# 4. HTTP Methods

HTTP requests use different **methods** to indicate what the client wants to do.

Some common methods are:

* **GET** — request information
* **POST** — send information to the server
* **PUT/PATCH** — modify existing information
* **DELETE** — delete information

For example:

```text
GET /students
```

could mean:

> "Give me information about students."

Whereas:

```text
POST /api/attendance
```

could mean:

> "I want to submit an attendance record."

Our attendance application will primarily use requests such as **GET** and **POST**.

---

# 5. Sending Data to the Backend

Our application needs to do more than simply display a webpage.

Suppose the student sees:

```text
┌────────────────────────────┐
│     Canvas Attendance      │
│                            │
│     Code: [ ABC123 ]       │
│                            │
│         [ Submit ]         │
└────────────────────────────┘
```

The student enters:

```text
ABC123
```

and clicks **Submit**.

The frontend JavaScript now needs to tell the backend:

> "This student submitted attendance code ABC123."

The browser can do this with a **POST request**:

```text
POST /api/attendance
```

The request can contain data such as:

```json
{
    "attendanceCode": "ABC123"
}
```

The architecture now becomes:

```text
Student
   │
   │ enters ABC123
   ▼
Browser
   │
   │ JavaScript
   │
   │ POST /api/attendance
   │ { "attendanceCode": "ABC123" }
   ▼
Express
   │
   │ backend logic
   ▼
PostgreSQL
```

This is one of the most important interfaces in our application:

**the interface between the frontend and backend.**

---

# 6. The Frontend/Backend API Contract

The frontend and backend need to agree on **how they communicate**.

The frontend developer does not need to know exactly how the backend validates attendance.

The backend developer does not need to know exactly how the frontend button is styled.

Instead, they need to agree on the interface between them.

### Frontend → Backend

When the user clicks **Submit**, what request will the frontend send?

For example:

```text
POST /api/attendance
```

with:

```json
{
    "attendanceCode": "ABC123"
}
```

### Backend → Frontend

Then we need to decide:

> "What does the backend send back?"

For example, successful attendance:

```json
{
    "success": true,
    "message": "Attendance recorded"
}
```

Or failure:

```json
{
    "success": false,
    "message": "Invalid attendance code"
}
```

Now both developers can work independently.

The frontend developer knows:

> "I need to send a POST request to `/api/attendance` with this JSON."

The backend developer knows:

> "My backend needs to accept POST `/api/attendance`, process the request, and return the agreed response."

**That's an API contract.**

And that's one of the most important things our team needs to establish.

---

# 7. The Database Has a Similar Interface

The backend also needs to communicate with the database.

We need to decide:

> "What information does the backend need from the database?"

For example, the database might eventually have tables such as:

```text
students
────────
student_id
name
canvas_id

attendance_sessions
───────────────────
session_id
course_id
code
expires_at

attendance_records
───────────────────
student_id
session_id
timestamp
```

These are **not the final schema**. They are simply an illustration of the kind of information our application may need to store.

The database developer will design the actual PostgreSQL schema.

**The backend developer does not need to know how every table is physically implemented.**

However, the backend developer does need to know:

> "What data can I ask the database for?"

and:

> "What data can I put into the database?"

So there is another interface:

```text
Backend
   │
   │ SQL queries
   ▼
PostgreSQL
```

---

# 8. Two Communication Boundaries

We now have several components communicating with each other.

The important thing is that each communication boundary has its own interface.

### Frontend ↔ Backend

Communicate using:

**HTTP / API**

```text
Frontend
   │
   │ HTTP
   ▼
Backend
```

### Backend ↔ Database

Communicate using:

**SQL / PostgreSQL connection**

```text
Backend
   │
   │ SQL
   ▼
Database
```

### Backend ↔ Canvas

Communicate using:

**Canvas API / HTTP**

```text
Backend
   │
   │ HTTP / API
   ▼
Canvas
```

So the backend becomes the **central middleman**:

```text
                         ┌──────────────┐
                         │    Canvas    │
                         └──────▲───────┘
                                │
                                │ API
                                │
┌──────────┐     HTTP      ┌────┴─────┐      SQL      ┌────────────┐
│ Frontend │ ─────────────►│ Backend  │ ────────────►│ PostgreSQL │
│          │ ◄─────────────│          │ ◄────────────│            │
└──────────┘               └──────────┘              └────────────┘
                               │
                               │
                        Authentication
                         Validation
                       Business Logic
```

The backend is therefore responsible for coordinating the major components of the application.

It receives requests from the frontend, decides what should happen, communicates with other systems when necessary, and sends the appropriate response back to the frontend.

---

# 9. A Complete Attendance Attempt

Now let's imagine that the entire system is already running.

A student wants to record their attendance.

### Step 1 — Student Opens the Website

The student navigates to the attendance website.

The browser sends:

```text
Student
   │
   │ GET /
   ▼
Backend
```

Express receives the request.

The server sends back the files needed for the webpage:

```text
index.html
style.css
script.js
```

The browser then uses those files to display the attendance page.

---

### Step 2 — Student Enters the Code

The student enters:

```text
ABC123
```

This is happening entirely in the browser.

The frontend JavaScript detects that the student clicked **Submit**.

---

### Step 3 — Frontend Sends the Attendance Request

The frontend sends:

```text
Browser
   │
   │ POST /api/attendance
   │
   │ { "attendanceCode": "ABC123" }
   ▼
Backend
```

The backend now has the student's attendance request.

---

### Step 4 — Backend Validates the Request

The backend receives the request and begins checking whether the attendance should actually be recorded.

For example:

```text
Is the user authenticated?

Is the request coming from an allowed network?

Is ABC123 a valid attendance code?

Is the attendance session still active?

Has this student already been marked present?
```

These checks belong on the backend because the browser cannot be trusted to enforce them.

---

### Step 5 — Backend Talks to PostgreSQL

The backend may need information from the database.

For example:

```text
Backend
   │
   │ "Is ABC123 a valid active session?"
   ▼
PostgreSQL
   │
   │ "Yes."
   ▼
Backend
```

The backend can then use that information to continue processing the attendance request.

---

### Step 6 — Backend Talks to Canvas

If the application needs to communicate with Canvas, the backend can make the appropriate Canvas API request:

```text
Backend
   │
   │ Canvas API request
   ▼
Canvas
   │
   │ response
   ▼
Backend
```

The exact Canvas operation will depend on how our team ultimately designs the application.

---

### Step 7 — Backend Responds to the Browser

Once the backend has finished processing the request, it sends an HTTP response back to the browser.

For example:

```text
Backend
   │
   │ HTTP response
   │
   │ { "success": true }
   ▼
Browser
```

The frontend JavaScript receives the response and displays:

> **Attendance recorded!**

The complete process therefore looks like:

```text
Student
   │
   │ enters attendance code
   ▼
Browser
   │
   │ POST /api/attendance
   ▼
Backend
   │
   ├── Authenticate user
   │
   ├── Check network requirements
   │
   ├── Validate attendance code
   │
   ├── Check attendance session
   │
   ├── Check for duplicate attendance
   │
   ├── Communicate with PostgreSQL
   │
   └── Communicate with Canvas when necessary
   │
   ▼
Browser
   │
   ▼
"Attendance recorded!"
```

This is the basic architecture of our attendance application.

The next step is to define these interfaces more precisely and then begin implementing the individual components.
