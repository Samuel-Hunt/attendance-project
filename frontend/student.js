
/* =========================================
   AttendMe Student Portal
   Frontend JavaScript
========================================= */

// Student ID elements
const studentForm = document.getElementById("studentForm");
const studentIdInput = document.getElementById("studentId");
const errorMessage = document.getElementById("errorMessage");

const formCard = document.querySelector(".form-card");

// Device verification elements
const nextStep = document.getElementById("nextStep");
const studentMessage = document.getElementById("studentMessage");
const backButton = document.getElementById("backButton");

const verifyButton = document.getElementById("verifyButton");
const verificationStatus =
    document.getElementById("verificationStatus");

// QR scanner elements
const qrSection = document.getElementById("qrSection");

// Progress indicator
const steps = document.querySelectorAll(".step");

// Application state
let demoVerified = false;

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

    // Show device verification
    nextStep.classList.remove("d-none");

    studentMessage.textContent =
        "Student ID: " + studentId;

    // Update progress
    updateProgress(1);

});


// Show error message
function showError(message) {

    errorMessage.textContent = message;

    studentIdInput.classList.add("is-invalid");

    studentIdInput.focus();

}

/* =========================================
   STEP 2: DEVICE VERIFICATION (DEMO)
========================================= */

verifyButton.addEventListener("click", function() {

    if (demoVerified) return;

    verificationStatus.textContent =
        "Status: Checking device (demo)...";

    verifyButton.disabled = true;

    // Simulate device verification
    setTimeout(function() {

        demoVerified = true;

        verificationStatus.textContent =
            "Status: Demo verification complete";

        verificationStatus.style.color = "green";

        // Automatically open QR scanner screen
        nextStep.classList.add("d-none");

        qrSection.classList.remove("d-none");

        // Update progress to Step 3
        updateProgress(2);

    }, 1500);

});


/* =========================================
   STEP 3: QR SCANNER
========================================= */

const scanButton = document.getElementById("scanButton");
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

                // Current frontend-only behavior:
                // display decoded link, not attendance success.
                showDecodedQR(decodedText);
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

// Current result: show decoded QR only
// Preset QR values for testing
const validQR = "https://link.brawlstars.com/voucher/77bf3b55-ff33-4eeb-b67d-94fdd061ff82";

// Preset session information
const testSessionId = "SESSION-001";

// Keep the same reference for repeated scans
// of the same student and session in this demo.
const demoReferences = new Map();

function showDecodedQR(decodedText) {

    // Compare QR contents
    if (decodedText.trim() === validQR) {

        const studentId = studentIdInput.value.trim();

        // Create a unique demo reference for
        // each student/session combination
        const recordKey = testSessionId + ":" + studentId;

        if (!demoReferences.has(recordKey)) {
            const randomCode = Math.random()
                .toString(36)
                .substring(2, 8)
                .toUpperCase();

            demoReferences.set(
                recordKey,
                "ATT-" + randomCode
            );
        }

        // Display successful session
        qrSection.classList.add("d-none");
        attendanceResult.classList.remove("d-none");

        resultTitle.textContent = "Session Logged";

        resultMessage.textContent =
            "Attendance recorded (demo)." +
            "\nSession ID: " + testSessionId +
            "\nStudent ID: " + studentId +
            "\nReference Code: " + demoReferences.get(recordKey);

        resultMessage.style.whiteSpace = "pre-line";

        successDetails.classList.add("d-none");
        scanAgainButton.classList.add("d-none");

    } else {

        // Invalid or expired QR: rescan QR
        showExpiredQR();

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
   FUTURE BACKEND RESPONSE HANDLING
========================================= */

// Call this only after the backend confirms
// that attendance was actually recorded.
function showAttendanceRecorded(code) {

    qrSection.classList.add("d-none");
    attendanceResult.classList.remove("d-none");

    resultTitle.textContent = "Attendance Recorded";

    resultMessage.textContent =
        "Your attendance has been successfully recorded.";

    referenceCode.textContent = code;

    successDetails.classList.remove("d-none");
    scanAgainButton.classList.add("d-none");
}

// Call this when backend reports QR expiration.
function showExpiredQR() {

    qrSection.classList.add("d-none");
    attendanceResult.classList.remove("d-none");

    resultTitle.textContent = "QR Code Expired";

    resultMessage.textContent =
        "This QR code is invalid or has expired. " +
        "Please scan the latest QR code " +
        "displayed by your professor.";

    resultMessage.style.whiteSpace = "normal";

    successDetails.classList.add("d-none");

    scanAgainButton.classList.remove("d-none");
    scanAgainButton.textContent = "Rescan QR Code";
}

/* =========================================
   BACK BUTTON
========================================= */

backButton.addEventListener("click", function() {

    // Return to Student ID form
    nextStep.classList.add("d-none");

    formCard.classList.remove("d-none");

    // Reset demo verification
    demoVerified = false;

    verifyButton.disabled = false;

    verifyButton.textContent =
        "Verify Device (Demo)";

    verificationStatus.textContent =
        "Status: Not Verified";

    verificationStatus.style.color = "black";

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
