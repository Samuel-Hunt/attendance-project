import { service, status } from "./service.js";

const params = new URLSearchParams(location.search);
const checkInId = params.get("checkin");
const scannedSlot = params.get("slot");
const displayId = checkInId || params.get("display");
const element = id => document.getElementById(id);
const qr = element("qr");
const link = element("checkin-link");
const button = element("checkin");
const receipt = element("receipt");
const message = element("message");
const rotation = element("rotation");
const receiptKey = "attendme.demo.receipt." + displayId;
let currentUrl;
let updating = false;

function showMessage(text) {
    if (message.textContent !== text) message.textContent = text;
}

function clearDisplay() {
    currentUrl = null;
    qr.hidden = true;
    rotation.hidden = true;
    qr.replaceChildren();
    link.hidden = true;
    button.hidden = true;
    element("timer").textContent = "";
}

async function refresh() {
    if (updating) return;
    updating = true;
    try {
        const session = displayId && await service.publicSession(displayId, scannedSlot);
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
        link.href = session.checkInUrl;
        link.hidden = false;
        if (typeof window.QRCode !== "function") {
            showMessage("QR code unavailable. You can open the demo check-in link below.");
            return;
        }
        if (currentUrl !== session.checkInUrl) {
            qr.replaceChildren();
            new window.QRCode(qr, { text: session.checkInUrl, width: 256, height: 256 });
            currentUrl = session.checkInUrl;
        }
        qr.hidden = false;
        rotation.hidden = false;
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
