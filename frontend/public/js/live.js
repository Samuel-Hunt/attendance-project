import { QR_ROTATION_MS, service, status } from "./service.js";
import { loadVerifiedQr, startVerifiedQr, verifiedQrAvailable, verifiedQrStarted } from "./verified-qr.js";

const params = new URLSearchParams(location.search);
const checkInId = params.get("checkin");
const scannedSlot = params.get("slot");
const displayId = checkInId || params.get("display");
const element = id => document.getElementById(id);
const qr = element("qr");
const qrDisplay = element("qr-display");
const link = element("checkin-link");
const button = element("checkin");
const receipt = element("receipt");
const message = element("message");
const rotation = element("rotation");
const startVerified = element("start-verified");
const verifiedStatus = element("verified-status");
const receiptKey = "attendme.demo.receipt." + displayId;
let currentUrl;
let verifiedQr;
let displayedSession;
let rotationTimer;
let updating = false;

function showMessage(text) {
    if (message.textContent !== text) message.textContent = text;
}

function clearDisplay() {
    clearTimeout(rotationTimer);
    currentUrl = null;
    qrDisplay.hidden = true;
    rotation.hidden = true;
    qr.replaceChildren();
    link.hidden = true;
    button.hidden = true;
    startVerified.hidden = true;
    verifiedStatus.hidden = true;
    element("timer").textContent = "";
}

async function refresh() {
    if (updating) return;
    updating = true;
    try {
        let session = displayId && await service.publicSession(displayId, scannedSlot);
        if (!session) {
            clearDisplay();
            showMessage("Session unavailable in this browser. Demo sessions are stored in the browser that created them.");
            return;
        }
        element("course").textContent = `${session.course} · Section ${session.section}`;
        element("title").textContent = session.title;
        const state = status(session);
        if (state !== "Live" || !session.checkInUrl) {
            clearDisplay();
            showMessage(state === "Upcoming"
                ? `Attendance opens ${new Date(session.startsAt).toLocaleString()}.`
                : "Attendance is closed.");
            return;
        }
        displayedSession = session;
        const verified = !checkInId && verifiedQrStarted(displayId);
        const canStartVerified = session.canStartVerified || verifiedQrAvailable(displayId);
        startVerified.hidden = Boolean(checkInId || verified || !canStartVerified);
        verifiedStatus.hidden = Boolean(checkInId || !canStartVerified);
        if (!verifiedStatus.textContent && !checkInId) {
            verifiedStatus.textContent = "Demo QR. Start verified QR to save check-ins to the roster.";
        }

        if (verified) {
            if (!verifiedQr || verifiedQr.qrRefreshAt <= Date.now()) verifiedQr = await loadVerifiedQr(displayId);
            session = { ...session, ...verifiedQr };
            verifiedStatus.textContent = "Verified check-ins are saved to the attendance database.";
        }
        clearTimeout(rotationTimer);
        rotationTimer = setTimeout(refresh, Math.max(0, session.qrRefreshAt - Date.now()));
        const seconds = Math.max(0, Math.ceil((Date.parse(session.expiresAt) - Date.now()) / 1000));
        element("timer").textContent = `Closes in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
        if (checkInId) {
            const reference = localStorage.getItem(receiptKey);
            button.hidden = Boolean(reference) || !session.scanAccepted;
            if (reference) receipt.textContent = `Your demo reference ID is ${reference}.`;
            showMessage(reference || session.scanAccepted
                ? "Demo attendance check-in"
                : "This QR code has expired. Scan the current code to check in.");
            return;
        }
        link.textContent = verified ? "Open student check-in" : "Open demo check-in";
        link.href = session.checkInUrl;
        link.hidden = false;
        if (typeof window.QRCode !== "function") {
            showMessage("QR code unavailable. You can open the check-in link below.");
            return;
        }
        if (currentUrl !== session.checkInUrl) {
            currentUrl = session.checkInUrl;
            qrDisplay.hidden = true;
            qr.replaceChildren();
            try {
                new window.QRCode(qr, {
                    text: currentUrl,
                    width: 320,
                    height: 320,
                    correctLevel: window.QRCode.CorrectLevel.L,
                });
                qr.style.setProperty("--qr-sweep-duration", `${QR_ROTATION_MS}ms`);
                qr.style.setProperty("--qr-sweep-delay", `-${Math.max(0, Date.now() - session.qrStartedAt)}ms`);
                // Apply the hidden state before showing the new code to restart its sweep.
                void qrDisplay.offsetWidth;
                qrDisplay.hidden = false;
            } catch (error) {
                qr.replaceChildren();
                qrDisplay.hidden = true;
                console.warn("Could not render the attendance QR code.", error);
            }
        }
        rotation.hidden = qrDisplay.hidden;
        if (qrDisplay.hidden) {
            showMessage("QR code unavailable. You can open the check-in link below.");
            return;
        }
        const refreshIn = Math.max(0, Math.ceil((session.qrRefreshAt - Date.now()) / 1000));
        rotation.textContent = session.qrRefreshAt < Date.parse(session.expiresAt)
            ? `QR refreshes in ${refreshIn}s`
            : "Final QR code";
        showMessage("Scan to open attendance check-in.");
    } catch (error) {
        clearDisplay();
        showMessage(error.message);
    } finally {
        updating = false;
    }
}

startVerified.addEventListener("click", async () => {
    startVerified.disabled = true;
    try {
        await startVerifiedQr(displayId, displayedSession);
        await refresh();
    } catch (error) {
        verifiedStatus.textContent = error.message;
    } finally {
        startVerified.disabled = false;
    }
});

button.addEventListener("click", async () => {
    button.disabled = true;
    try {
        const record = await service.demoCheckIn(displayId, localStorage.getItem(receiptKey), scannedSlot);
        localStorage.setItem(receiptKey, record.referenceId);
        await refresh();
    } catch (error) {
        receipt.textContent = error.message;
    } finally {
        button.disabled = false;
    }
});

addEventListener("storage", refresh);
setInterval(refresh, 1000);
refresh();
