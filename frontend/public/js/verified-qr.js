const storageKey = id => `attendme.verified-qr.${id}`;
const sessionPath = id => `/attendance_sessions/${encodeURIComponent(id)}`;
const keyFor = id => JSON.parse(localStorage.getItem(storageKey(id)) || "null");

async function request(path, { key, body } = {}) {
    const headers = {};
    if (key) headers["X-AttendMe-QR-Key"] = key;
    if (body) headers["Content-Type"] = "application/json";
    const response = await fetch(path, {
        method: "POST", headers, body: body ? JSON.stringify(body) : undefined, cache: "no-store",
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
        const error = new Error(result?.error || "The verified QR service is unavailable.");
        error.status = response.status;
        throw error;
    }
    return result;
}

export function prepareVerifiedQr(id) {
    if (keyFor(id)) return;
    const key = Array.from(crypto.getRandomValues(new Uint8Array(32)),
        byte => byte.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(storageKey(id), JSON.stringify({ key }));
}

export function verifiedQrAvailable(id) {
    return Boolean(keyFor(id));
}

export function verifiedQrStarted(id) {
    return Boolean(keyFor(id)?.started);
}

export async function startVerifiedQr(id, session) {
    const remaining = (Date.parse(session.expiresAt) - Date.now()) / 1000;
    if (!(remaining > 0)) throw new Error("This session is closed.");
    prepareVerifiedQr(id);
    const state = keyFor(id);
    const { key } = state;
    localStorage.setItem(storageKey(id), JSON.stringify({ ...state, attempted: true }));
    await request("/attendance_sessions", {
        body: { course_id: session.course, section_number: session.section, duration: remaining,
            qr_session_id: id, qr_owner_key: key },
    });
    localStorage.setItem(storageKey(id), JSON.stringify({ key, attempted: true, started: true }));
}

export async function loadVerifiedQr(id) {
    const result = await request(sessionPath(id) + "/qr", { key: keyFor(id)?.key });
    if (!result?.token) throw new Error("The verified QR response is incomplete.");

    const url = new URL("../html/stu_index.html", import.meta.url);
    url.searchParams.set("sessionId", id);
    url.hash = new URLSearchParams({ token: result.token }).toString();
    const offset = Date.now() - result.now;
    return {
        checkInUrl: url.href,
        qrStartedAt: result.qrStartedAt + offset,
        qrRefreshAt: result.qrRefreshAt + offset,
        expiresAt: new Date(result.expiresAt + offset).toISOString(),
    };
}

export async function closeVerifiedQr(id) {
    const state = keyFor(id);
    if (!state?.attempted) return;
    try {
        await request(sessionPath(id) + "/close", { key: state.key });
    } catch (error) {
        if (state.started || ![404, 405, 501].includes(error.status)) throw error;
    }
}
