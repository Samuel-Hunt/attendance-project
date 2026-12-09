/* =========================================
   AttendMe Student Portal
   Frontend JavaScript
========================================= */

// Student ID elements
const studentForm = document.getElementById("studentForm");
const studentIdInput = document.getElementById("studentId");
const errorMessage = document.getElementById("errorMessage");

const formCard = document.querySelector(".form-card");

// QR scanner elements
const qrSection = document.getElementById("qrSection");

// Progress indicator
const steps = document.querySelectorAll(".step");

// Application state
let failedScanAttempts = 0;
let linkedQr = new URL(window.location.href);

// Override elements
const overrideSection =
    document.getElementById("overrideSection");

const overrideStudentId =
    document.getElementById("overrideStudentId");

const submitOverrideButton =
    document.getElementById("submitOverrideButton");

const overrideMessage =
    document.getElementById("overrideMessage");


/* =========================================
   STEP 1: STUDENT ID ENTRY
========================================= */

studentForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const studentId = studentIdInput.value.trim();

    // Clear previous errors
    errorMessage.textContent = "";
    studentIdInput.classList.remove("is-invalid");

    // Check empty input
    if (studentId === "") {
        showError("Please enter your Student ID.");
        return;
    }

    // Check Student ID format
    const idPattern = /^[a-zA-Z0-9-]+$/;

    if (!idPattern.test(studentId)) {
        showError(
            "Use only letters, numbers, or hyphens."
        );
        return;
    }

    // Hide Student ID form
    formCard.classList.add("d-none");

    qrSection.classList.remove("d-none");
    updateProgress(1);
    if (new URLSearchParams(linkedQr.hash.slice(1)).has("token")) {
        const scanned = linkedQr;
        linkedQr = new URL(window.location.href);
        linkedQr.hash = "";
        history.replaceState(null, "", linkedQr);
        scanHandled = true;
        scanButton.disabled = true;
        submitScannedQR(scanned);
    } else {
        scanButton.focus();
    }

});

// Show error message
function showError(message) {

    errorMessage.textContent = message;

    studentIdInput.classList.add("is-invalid");

    studentIdInput.focus();

}


/* =========================================
   STEP 2: QR SCANNER
========================================= */

const scanButton = document.getElementById("scanButton");
const backButton = document.getElementById("backButton");
const qrResult = document.getElementById("qrResult");

const attendanceResult =
    document.getElementById("attendanceResult");

const resultTitle =
    document.getElementById("resultTitle");

const resultMessage =
    document.getElementById("resultMessage");

const successDetails =
    document.getElementById("successDetails");

const referenceCode =
    document.getElementById("referenceCode");

const scanAgainButton =
    document.getElementById("scanAgainButton");

let qrScanner = null;
let scannerRunning = false;
let scannerStarting = false;
let scanHandled = false;

// One button opens the camera
scanButton.addEventListener("click", async function() {

    if (scannerStarting || scannerRunning) return;

    if (typeof Html5Qrcode === "undefined") {
        qrResult.textContent = "Scanner library not loaded.";
        return;
    }

    scannerStarting = true;
    scanHandled = false;
    scanButton.disabled = true;

    qrResult.textContent = "Opening camera...";

    try {
        if (!qrScanner) {
            qrScanner = new Html5Qrcode("qr-reader");
        }

        await qrScanner.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: 220 },

            async function(decodedText) {

                if (scanHandled) return;
                scanHandled = true;

                qrResult.textContent = "QR decoded.";

                await stopCamera();

                await submitScannedQR(decodedText);
            },

            function(error) {
                // Ignore unsuccessful frames.
            }
        );

        scannerRunning = true;

        if (!scanHandled) {
            qrResult.textContent =
                "Point your camera at the QR code.";
        }

    } catch (error) {
        console.error(error);
        qrResult.textContent =
            "Unable to access camera. Check permissions.";
        scanButton.disabled = false;
    } finally {
        scannerStarting = false;
    }
});

// Stop camera automatically after scan

async function stopCamera() {
    if (!qrScanner) return;

    try {
        if (qrScanner.isScanning) {
            await qrScanner.stop();
        }

        qrScanner.clear();
    } catch (error) {
        console.error("Camera stop error:", error);
    } finally {
        scannerRunning = false;
    }
}

async function submitScannedQR(decodedText) {
    try {
        let checkIn;
        try {
            checkIn = new URL(decodedText);
        } catch {
            throw new Error("Scan the professor's current attendance QR code.");
        }
        const sessionId = checkIn.searchParams.get("sessionId") || "";
        const token = new URLSearchParams(checkIn.hash.slice(1)).get("token") || "";
        if (checkIn.origin !== window.location.origin ||
            checkIn.pathname !== window.location.pathname ||
            !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(sessionId) ||
            !/^[a-f0-9]{48}$/.test(token)) {
            throw new Error("Scan the professor's current verified attendance QR code.");
        }
        const response = await fetch(`/attendance_sessions/${sessionId}/checkins`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token, student_id: studentIdInput.value.trim() })
        });
        const receipt = await response.json();
        if (!response.ok) throw new Error(receipt.error || "Attendance could not be saved.");
        showAttendanceRecorded(receipt);
    } catch (error) {
        failedScanAttempts++;
        showScanError(error.message);
        overrideSection.classList.toggle("d-none", failedScanAttempts < 3);
        overrideStudentId.value = studentIdInput.value.trim();
    }
}
// Return to scanner without repeating ID entry
scanAgainButton.addEventListener("click", function() {

    attendanceResult.classList.add("d-none");
    qrSection.classList.remove("d-none");

    qrResult.textContent = "";
    scanButton.disabled = false;
    scanHandled = false;
});


/* =========================================
   ATTENDANCE RESPONSE HANDLING
========================================= */

// Call this only after the backend confirms
// that attendance was actually recorded.
function showAttendanceRecorded(receipt) {

    qrSection.classList.add("d-none");
    attendanceResult.classList.remove("d-none");

    resultTitle.textContent = "Attendance Recorded";

    resultMessage.textContent =
        "Your attendance has been successfully recorded.";

    referenceCode.textContent = receipt.reference_code;
    document.getElementById("receiptCourse").textContent = receipt.course_id;
    document.getElementById("receiptSection").textContent = receipt.section_number;
    document.getElementById("receiptDate").textContent = receipt.session_date;
    document.getElementById("receiptSession").textContent = receipt.session_id;
    overrideSection.classList.add("d-none");

    successDetails.classList.remove("d-none");
    scanAgainButton.classList.add("d-none");
}

// Give students a way to retry a rejected scan.
function showScanError(message) {

    qrSection.classList.add("d-none");
    attendanceResult.classList.remove("d-none");

    resultTitle.textContent = "Attendance Not Recorded";
    resultMessage.textContent = message;

    resultMessage.style.whiteSpace = "normal";

    successDetails.classList.add("d-none");

    scanAgainButton.classList.remove("d-none");
    scanAgainButton.textContent = "Rescan QR Code";
}


/* =========================================
   BACK BUTTON
========================================= */

backButton.addEventListener("click", async function() {

    if (scannerStarting || scanHandled || backButton.disabled) return;

    backButton.disabled = true;
    await stopCamera();
    backButton.disabled = false;
    scanButton.disabled = false;
    qrResult.textContent = "";

    qrSection.classList.add("d-none");
    formCard.classList.remove("d-none");
    updateProgress(0);
    studentIdInput.focus();

});


/* =========================================
   PROGRESS  INDICATOR
========================================= */

function updateProgress(activeStep) {

    steps.forEach(function(step, index) {

        step.classList.remove("active");

        step.removeAttribute("aria-current");

        if (index === activeStep) {

            step.classList.add("active");

            step.setAttribute("aria-current", "step");

        }

    });

}


/* ======================================
   ATTENDANCE OVERRIDE REQUEST (DEMO)
====================================== */

submitOverrideButton.addEventListener("click", function() {

    const enteredId = overrideStudentId.value.trim();

    if (enteredId === "") {
        overrideMessage.textContent =
            "Please enter your Student ID.";
        overrideMessage.style.color = "red";
        return;
    }

    // Store override request in browser
    const requests = JSON.parse(
        localStorage.getItem("attendanceOverrides") || "[]"
    );

    requests.push({
        studentId: enteredId,
        requestDate: new Date().toISOString(),
        status: "Pending"
    });

    localStorage.setItem(
        "attendanceOverrides",
        JSON.stringify(requests)
    );

    overrideMessage.textContent =
        "Override request submitted (demo). " +
        "Your request is pending professor review.";

    overrideMessage.style.color = "green";

    submitOverrideButton.disabled = true;
});
