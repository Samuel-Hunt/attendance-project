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

# III. A Complete Attendance Attempt

Now let's walk through how a student actually records attendance in our system.

The attendance process has several layers of verification.

The important idea is that **no single piece of information is trusted by itself**.

We want to establish:

1. The student is connected to the University's **eduroam network**.
2. The student has accessed the correct **attendance session**.
3. The student's **registered device** is participating in the session.
4. The student knows the **student ID associated with that registered device**.
5. The student is physically present in the classroom when the attendance QR code is scanned.

The overall process therefore looks like:

```text
Student
   │
   │ Connects to eduroam
   ▼
University Network
   │
   │ Access attendance link
   ▼
Attendance Server
   │
   │ Verify network access
   ▼
Attendance Session
   │
   │ Student selects class/session
   ▼
Attendance Portal
   │
   │ Click "Begin Attendance"
   ▼
Dynamic QR Code
   │
   │ Changes every 10 seconds
   ▼
Student scans QR code
   │
   ▼
Device Verification
   │
   │ Enter Student ID
   ▼
Backend
   │
   ├── Verify QR code is still valid
   ├── Verify device is registered
   ├── Verify device belongs to that account
   ├── Verify Student ID matches the registered device
   └── Record attendance
```

---

## Step 1 — Student Connects to eduroam

Before the student can begin the attendance process, their device must be connected to the University's **eduroam network**.

The student receives or accesses a link that points to our attendance server.

The important security property here is that this link is only accessible when the student's device is connected to the appropriate network.

Conceptually:

```text
Student Device
      │
      │ Connected to eduroam
      ▼
University Network
      │
      │ Access attendance server
      ▼
Attendance Server
```

The server can therefore use the network connection as the **first layer of verification**.

This does not yet prove that the student is inside the classroom.

It only establishes:

> **"This device is connected to the University's authorized network."**

---

## Step 2 — Student Opens the Attendance Portal

Once the student's network connection has been verified, the link takes them to the attendance portal.

The portal can display information such as:

```text
┌─────────────────────────────────┐
│       Canvas Attendance         │
│                                 │
│       CS XXX — Computer         │
│       Networks                  │
│                                 │
│       Session: October 8        │
│       2:00 PM — 3:15 PM         │
│                                 │
│       [ Begin Attendance ]      │
└─────────────────────────────────┘
```

At this point, the student has been verified as being on the appropriate network, but **attendance has not yet been recorded**.

The student must explicitly begin the attendance process.

---

## Step 3 — Student Begins the Attendance Session

The student clicks:

```text
[ Begin Attendance ]
```

The backend then determines which attendance session is active.

For example:

```text
Course: CS XXX

Session:
October 8, 2026
2:00 PM — 3:15 PM

Status:
ACTIVE
```

The backend can then provide the student with the interface needed to participate in the attendance verification process.

---

## Step 4 — The Server Displays a Dynamic QR Code

The attendance session uses a **dynamic QR code**.

The QR code changes every **10 seconds**.

For example:

```text
┌────────────────────────────┐
│                            │
│       █████████████        │
│       ██ QR CODE ██        │
│       █████████████        │
│                            │
│       Expires in: 7s       │
│                            │
└────────────────────────────┘
```

The important property is that the QR code is **short-lived**.

Every 10 seconds:

```text
QR Code A
    │
    │ 10 seconds
    ▼
EXPIRES
    │
    ▼
QR Code B
    │
    │ 10 seconds
    ▼
EXPIRES
    │
    ▼
QR Code C
```

When a new QR code is generated, the previous QR code becomes invalid.

Therefore:

> **A QR code can only be used during its validity period.**

This prevents a student from simply taking a picture of a QR code and attempting to use that same code later.

The backend is responsible for determining whether a QR code is currently valid.

The frontend should **never be trusted to determine whether a QR code is valid**.

---

## Step 5 — Student Scans the QR Code

The student uses their registered device to scan the QR code displayed for the class.

The QR code represents the student's participation in the current attendance session.

Conceptually:

```text
                 Instructor / Classroom Display

                         QR CODE
                            │
                            │
                            ▼
                     ┌─────────────┐
                     │ QR Scanner  │
                     └──────┬──────┘
                            │
                            │
                            ▼
                     Student Device
```

Scanning the QR code does **not** immediately record attendance.

Instead, the scan triggers the next stage of the verification process.

The backend receives the request and begins verifying the device and student identity.

---

## Step 6 — The Backend Verifies the QR Code

When the QR code is scanned, the student's device sends the QR information to the backend.

Conceptually:

```text
Student Device
      │
      │ QR code information
      ▼
Backend
```

The backend checks whether the QR code:

* belongs to an active attendance session,
* has not expired,
* is the current valid QR code, and
* has not already been used improperly.

For example:

```text
QR Code
   │
   ▼
Backend
   │
   ├── Is this QR code valid?
   │
   ├── Is the attendance session active?
   │
   ├── Has the QR code expired?
   │
   └── Is this the current QR code?
```

If the QR code has expired, the backend rejects the attempt.

```text
Student Device
      │
      │ Expired QR code
      ▼
Backend
      │
      ▼
"QR code expired.
Please scan the current code."
```

This means that **scanning a QR code alone is not sufficient to record attendance**.

---

## Step 7 — The Device Must Be Associated With an Account

Our system allows a student account to have up to **three registered devices**.

Conceptually:

```text
Student Account
       │
       ├── Device 1
       │
       ├── Device 2
       │
       └── Device 3
```

Each registered device is associated with **one student account**.

The backend therefore maintains a relationship between:

```text
Student Account
       │
       │
       ▼
Registered Device
```

The exact identifier we will use to identify a device is **still to be determined**.

A MAC address is one possibility, but we have not yet finalized the device-identification mechanism.

The important requirement is that the system must have some reliable way to distinguish a registered device from an unregistered device.

---

## Step 8 — The Student Enters Their Student ID

After successfully scanning the QR code, the student is prompted to enter their student ID.

For example:

```text
┌────────────────────────────┐
│     Verify Attendance      │
│                            │
│  Student ID:               │
│  [____________________]    │
│                            │
│       [ Verify ]           │
└────────────────────────────┘
```

The student enters their student ID and submits it.

The browser sends the information to the backend.

```text
Student Device
      │
      │ Student ID
      │ + device information
      ▼
Backend
```

---

## Step 9 — Backend Verifies the Student/Device Relationship

The backend now performs the important identity check.

The system already knows which account the registered device belongs to.

It then checks whether the submitted student ID belongs to that same account.

Conceptually:

```text
Submitted Student ID
        │
        ▼
     Backend
        │
        ├── Find student account
        │
        ├── Identify registered device
        │
        └── Compare relationships
```

For example:

```text
Student ID: 12345678
       │
       ▼
Student Account A
       │
       ├── Device 1
       ├── Device 2
       └── Device 3
```

If the device belongs to Student Account A and the submitted student ID also belongs to Student Account A:

```text
Student ID
     │
     ▼
Account A
     ▲
     │
Registered Device
```

the verification succeeds.

If the device belongs to Account A but the submitted student ID belongs to Account B:

```text
Student ID
     │
     ▼
Account B

Registered Device
     │
     ▼
Account A
```

the verification fails.

This prevents someone from simply entering the student ID of an absent student on their own registered device.

In other words:

> **The student ID must match the account to which the device is registered.**

---

## Step 10 — Attendance Is Recorded

Only after all of the required verification steps succeed does the backend record attendance.

The backend has now established:

```text
✓ Device is connected to eduroam

✓ Student accessed the attendance session

✓ QR code belongs to the active session

✓ QR code has not expired

✓ Device is registered

✓ Device belongs to a specific student account

✓ Submitted student ID belongs to that same account
```

The backend can then create the attendance record.

Conceptually:

```text
Student
   │
   ▼
eduroam verification
   │
   ▼
Attendance session
   │
   ▼
Dynamic QR code
   │
   ▼
Device verification
   │
   ▼
Student ID verification
   │
   ▼
Attendance recorded
```

The backend may store information such as:

```text
Attendance Record

student_id
session_id
device_id
timestamp
```

The exact database schema will be determined separately.

---

## Step 11 — Backend Responds to the Browser

After the attendance record has been successfully created, the backend sends a response to the student's browser.

For example:

```json
{
    "success": true,
    "message": "Attendance recorded successfully."
}
```

The frontend can then display:

```text
┌────────────────────────────┐
│                            │
│    ✓ Attendance Recorded   │
│                            │
│    You are marked present. │
│                            │
└────────────────────────────┘
```

If any verification step fails, the backend instead returns an appropriate error.

For example:

```text
QR code expired
```

or:

```text
Device is not registered
```

or:

```text
Student ID does not match the registered device
```

---

# Complete Attendance Flow

The complete process can therefore be summarized as:

```text
┌───────────────────────┐
│ Student connects to   │
│      eduroam          │
└───────────┬───────────┘
            │
            ▼
┌───────────────────────┐
│ Access attendance     │
│        link           │
└───────────┬───────────┘
            │
            ▼
┌───────────────────────┐
│ Network verification  │
│       succeeds        │
└───────────┬───────────┘
            │
            ▼
┌───────────────────────┐
│ Attendance session /  │
│       portal          │
└───────────┬───────────┘
            │
            │ Student clicks
            │ "Begin Attendance"
            ▼
┌───────────────────────┐
│ Dynamic QR code       │
│      displayed        │
└───────────┬───────────┘
            │
            │ Changes every
            │ 10 seconds
            ▼
┌───────────────────────┐
│ Student scans QR code │
└───────────┬───────────┘
            │
            ▼
┌───────────────────────┐
│ Backend verifies QR   │
│ code is still valid   │
└───────────┬───────────┘
            │
            ▼
┌───────────────────────┐
│ Device verification   │
│                       │
│ Is this a registered  │
│ device?               │
└───────────┬───────────┘
            │
            ▼
┌───────────────────────┐
│ Student enters        │
│      Student ID       │
└───────────┬───────────┘
            │
            ▼
┌───────────────────────┐
│ Backend verifies that │
│ Student ID belongs to │
│ the account associated │
│ with this device      │
└───────────┬───────────┘
            │
            │ Verification succeeds
            ▼
┌───────────────────────┐
│ Attendance recorded   │
└───────────────────────┘
```

The key security principle is that **each step provides a different piece of evidence**.

```text
eduroam
   │
   └── "This device is on the authorized network."

QR code
   │
   └── "This device is participating in the current
        classroom attendance session."

Registered device
   │
   └── "This device is associated with this student account."

Student ID
   │
   └── "The person claiming this account knows the
        student ID associated with the registered device."
```

The backend combines these checks before recording attendance.

Most importantly, **the frontend never makes the final attendance decision**.

The browser can display the QR code, scan it, collect the student's ID, and display the result, but the **backend is responsible for determining whether the attendance attempt is valid**.
