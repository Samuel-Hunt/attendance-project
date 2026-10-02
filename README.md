# Web Development Fundamentals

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
