
/* =========================================
   AttendMe Professor Portal
   Frontend JavaScript
========================================= */

// QR refresh interval (seconds)
const QR_REFRESH_TIME = 10;

// Current session information
let currentSession = null;

// QR rotation timer
let qrTimer = null;
let secondsRemaining = QR_REFRESH_TIME;

// QR Link element
let generatedStudentLink = "";

/* =========================================
   STEP 1: CREATE ATTENDANCE SESSION
========================================= */

const sessionForm = document.getElementById("sessionForm");

if (sessionForm) {

    const dateInput = document.getElementById("sessionDate");

    // Automatically select today's local date
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    dateInput.value = year + "-" + month + "-" + day;

    sessionForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        /*
        const className =
            document.getElementById("className").value.trim();
        */

        const courseId =
            document.getElementById("courseId").value.trim();

        const sectionNumber =
            document.getElementById("sectionNumber").value.trim();

        const sessionDate =
            document.getElementById("sessionDate").value;
        const durationMinutes = Number(document.getElementById("sessionDuration").value);

        if (/* !className || */ !courseId || !sectionNumber || !sessionDate) {
            alert("Please complete all required fields.");
            return;
        }

        // Generate a unique demo session ID
        const sessionId =
            "SES-" + Date.now() + "-" +
            Math.random().toString(36).substring(2, 6).toUpperCase();


        // Send session info to server.
        const submitButton = sessionForm.querySelector("button[type=submit]");
        submitButton.disabled = true;

        let createdSession;
        try {
            createdSession = await api.createSession(courseId, sessionId, durationMinutes * 60);
        } catch (e) {
            console.error(e);
            alert(
                e.status === undefined
                ? "Can't reach the server. Please try again."
                : "The server could not create and store the attendance session. Please try again."
            );
            submitButton.disabled = false;
            return;
        }


        currentSession = {
            /* className: className, */
            courseNumber: createdSession.course_id,
            sectionNumber: sectionNumber,
            sessionDate: sessionDate,
            durationMinutes: durationMinutes,
            expiresAt: Date.parse(createdSession.expires_at),
            sessionId: createdSession.session_id,
            active: true
        };

        // Save session for navigation between pages
        sessionStorage.setItem(
            "attendmeSession",
            JSON.stringify(currentSession)
        );

        // Open active session page
        window.location.href = "./active_sess.html";

    });
}


/* =========================================
   STEP 2: DISPLAY ACTIVE SESSION
========================================= */

const qrContainer = document.getElementById("qrcode");
const copyLinkButton = document.getElementById("copyLinkButton");
const endSessionButton = document.getElementById("endSessionButton");

if (qrContainer) {

    const savedSession =
        sessionStorage.getItem("attendmeSession");

    if (!savedSession) {

        alert("No attendance session found.");
        window.location.href = "./create_sess.html";

    } else {

        try {
            currentSession = JSON.parse(savedSession);
        } catch (error) {
            currentSession = null;
        }

        if (!currentSession || !currentSession.active) {

            alert("No active session found.");
            window.location.href = "./create_sess.html";

        } else {

            displaySessionInformation();
            if (!expireSessionIfDue()) {
                generateStudentLink();
                generateQRCode();
                startQRRotation();
            }

        }
    }
}


/* =========================================
   STEP 3: DISPLAY SESSION INFORMATION
========================================= */

function displaySessionInformation() {

    
    /*
    document.getElementById("displayClass").textContent =
        currentSession.className;
    */
    document.getElementById("displayCourse").textContent =
        currentSession.courseNumber;

    document.getElementById("displaySection").textContent =
        currentSession.sectionNumber || "N/A";

    document.getElementById("displayDate").textContent =
        currentSession.sessionDate;

    document.getElementById("displaySessionId").textContent =
        currentSession.sessionId;

    document.getElementById("displayDuration").textContent =
        currentSession.durationMinutes == null
            ? "Not set"
            : `${currentSession.durationMinutes} minutes`;
}


/* =========================================
   STEP 4: GENERATE STUDENT PORTAL LINK
========================================= */

function generateStudentLink() {

    const studentURL = new URL(
        "./stu_index.html",
        window.location.href
    );

    studentURL.searchParams.set(
        "sessionId",
        currentSession.sessionId
    );

    /*
    studentURL.searchParams.set(
        "className",
        currentSession.className
    );
    */

    studentURL.searchParams.set(
        "courseNumber",
        currentSession.courseNumber
    );

    studentURL.searchParams.set(
        "section",
        currentSession.sectionNumber
    );

    studentURL.searchParams.set(
        "date",
        currentSession.sessionDate
    );

    generatedStudentLink = studentURL.toString();
}


/* =========================================
   STEP 5: COPY STUDENT LINK
========================================= */

if (copyLinkButton) {

    copyLinkButton.addEventListener("click", async function() {
        if (expireSessionIfDue()) return;

        const copyMessage =
            document.getElementById("copyMessage");

        if (!generatedStudentLink) {
            copyMessage.textContent =
                "Student link is not ready.";
            copyMessage.style.color = "red";
            return;
        }

        try {

            await navigator.clipboard.writeText(
                generatedStudentLink
            );

            copyMessage.textContent =
                "Student link copied successfully!";

            copyMessage.style.color = "green";

        } catch (error) {

            // Fallback: select link for manual copying
            window.prompt(
                "Copy this student link:",
                generatedStudentLink
            );

            copyMessage.textContent =
                "Please copy the link from the popup.";

            copyMessage.style.color = "black";
        }

    });
}


/* =========================================
   STEP 6: GENERATE DYNAMIC QR CODE
========================================= */

function generateQRCode() {

    if (!currentSession || !currentSession.active) {
        return;
    }

    if (typeof QRCode === "undefined") {
        document.getElementById("qrStatus").textContent =
            "QR library could not be loaded.";
        return;
    }

    // Clear previous QR
    qrContainer.innerHTML = "";

    // Generate a new random demo token
    const token = generateRandomToken();

    // Information contained in the QR
    const qrData = JSON.stringify({
        app: "AttendMe",
        sessionId: currentSession.sessionId,
        token: token,
        generatedAt: new Date().toISOString()
    });

    // Display QR code
    new QRCode(qrContainer, {
        text: qrData,
        width: 240,
        height: 240,
        correctLevel: QRCode.CorrectLevel.M
    });

    document.getElementById("qrStatus").textContent =
        "QR Code Updated (Demo)";

    secondsRemaining = QR_REFRESH_TIME;

    document.getElementById("countdown").textContent =
        secondsRemaining;
}


/* =========================================
   STEP 7: RANDOM TOKEN GENERATOR
========================================= */

function generateRandomToken() {

    // Generate random token using browser crypto
    const randomValues = new Uint8Array(16);

    crypto.getRandomValues(randomValues);

    return Array.from(randomValues)
        .map(value => value.toString(16).padStart(2, "0"))
        .join("");
}


/* =========================================
   STEP 8: ROTATE QR EVERY 10 SECONDS
========================================= */

function startQRRotation() {

    // Prevent multiple timers
    if (qrTimer !== null) {
        clearInterval(qrTimer);
    }

    qrTimer = setInterval(function() {
        if (expireSessionIfDue()) return;

        secondsRemaining--;

        document.getElementById("countdown").textContent =
            secondsRemaining;

        if (secondsRemaining <= 0) {
            generateQRCode();
        }

    }, 1000);
}


/* =========================================
   STEP 9: END ATTENDANCE SESSION
========================================= */

function expireSessionIfDue() {
    if (currentSession?.expiresAt == null || Date.now() < currentSession.expiresAt) {
        return false;
    }

    clearInterval(qrTimer);
    qrTimer = null;
    qrContainer.replaceChildren();
    generatedStudentLink = "";
    copyLinkButton.disabled = true;
    endSessionButton.disabled = true;
    document.getElementById("countdown").textContent = "0";
    document.getElementById("qrStatus").textContent = "Session expired.";
    document.getElementById("copyMessage").textContent = "";
    return true;
}

if (endSessionButton) {

    endSessionButton.addEventListener("click", function() {
        if (expireSessionIfDue()) return;

        const confirmation = confirm(
            "Are you sure you want to end this attendance session?"
        );

        if (!confirmation) {
            return;
        }

        // Stop QR rotation
        if (qrTimer !== null) {
            clearInterval(qrTimer);
            qrTimer = null;
        }

        // Mark session inactive in this browser
        if (currentSession) {
            currentSession.active = false;

            sessionStorage.setItem(
                "attendmeSession",
                JSON.stringify(currentSession)
            );
        }

        // Remove QR code
        qrContainer.innerHTML = "";

        alert("Attendance session ended.");

        window.location.href = "./legacy-professor.html";

    });
}