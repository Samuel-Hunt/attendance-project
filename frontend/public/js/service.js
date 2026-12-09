import { overrideAccount } from "./auth-config.js";
import { closeVerifiedQr } from "./verified-qr.js";

// UI code depends on this async interface. Swap this export for an HTTP adapter.
const DATA_KEY = "attendme.professor.demo.v1";
const ACCOUNT_KEY = "attendme.professor.account.v1";
const read = () => JSON.parse(localStorage.getItem(DATA_KEY) || '{"accounts":[],"classes":[],"sessions":[]}');
const save = data => localStorage.setItem(DATA_KEY, JSON.stringify(data));
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const SESSION_ID_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const QR_ROTATION_MS = 5_000;

function qrSlot(session, now) {
    return Math.floor((now - Date.parse(session.startsAt)) / QR_ROTATION_MS);
}

function acceptsScan(slot, scannedSlot) {
    return scannedSlot === String(slot);
}

function newSessionId(sessions) {
    let id;
    do {
        const bytes = crypto.getRandomValues(new Uint8Array(8));
        id = Array.from(bytes, byte => SESSION_ID_ALPHABET[byte % SESSION_ID_ALPHABET.length]).join("");
    } while (sessions.some(session => same(session.id, id)));
    return id;
}

export function status(session, now = Date.now()) {
    if (session.endedAt || now >= Date.parse(session.expiresAt)) return "Past";
    return now < Date.parse(session.startsAt) ? "Upcoming" : "Live";
}

async function passwordHash(password, salt) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const hash = await crypto.subtle.deriveBits({
        name: "PBKDF2", salt: encoder.encode(salt), iterations: 600000, hash: "SHA-256",
    }, key, 256);
    return Array.from(new Uint8Array(hash)).join(",");
}

function publicAccount({ id, name, email }) {
    return { id, name, email };
}

function signedInAccount(data) {
    const id = sessionStorage.getItem(ACCOUNT_KEY);
    if (overrideAccount) return overrideAccount.id === id ? overrideAccount : null;
    return data.accounts.find(item => item.id === id) ?? null;
}

function ownedClass(data, classId) {
    const owner = signedInAccount(data)?.id;
    const course = data.classes.find(item => item.id === classId && item.owner === owner);
    if (!course) throw new Error("Class unavailable.");
    return course;
}

function hasClassConflict(data, { id, owner, code, year, semester }) {
    return data.classes.some(course => course.id !== id && course.owner === owner &&
        same(course.code, code) && course.year === year && course.semester === semester);
}

function validateSessionWindow(data, course, { id, section, startsAt, expiresAt }) {
    const start = Date.parse(startsAt);
    const end = Date.parse(expiresAt);
    if (!course.sections.includes(section)) throw new Error("Choose a class section.");
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end <= Date.now()) {
        throw new Error("Expiration must be in the future and after activation.");
    }
    if (data.sessions.some(session => session.id !== id && session.classId === course.id &&
        session.section === section && !session.endedAt &&
        start < Date.parse(session.expiresAt) && end > Date.parse(session.startsAt))) {
        throw new Error("Another session overlaps this time for the selected section.");
    }
}

function csvCell(value) {
    let text = String(value ?? "");
    if (/^\s*[=+@-]|^[\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
}

export const service = {
    get authMode() {
        return overrideAccount ? "override" : "standard";
    },

    async account() {
        const account = signedInAccount(read());
        return account ? publicAccount(account) : null;
    },

    async signUp({ name, email, password }) {
        if (overrideAccount) throw new Error("Sign in with the configured demo account.");
        const id = crypto.randomUUID();
        const passwordDigest = await passwordHash(password, id);
        const data = read();
        if (data.accounts.some(item => same(item.email, email))) throw new Error("That email already has a demo account.");
        data.accounts.push({ id, name, email, passwordDigest });
        save(data);
        sessionStorage.setItem(ACCOUNT_KEY, id);
    },

    async signIn({ email, password }) {
        if (overrideAccount) {
            if (!same(overrideAccount.email, email) || overrideAccount.password !== password) {
                throw new Error("Email or password is incorrect.");
            }
            sessionStorage.setItem(ACCOUNT_KEY, overrideAccount.id);
            return;
        }
        const account = read().accounts.find(item => same(item.email, email));
        if (!account || account.passwordDigest !== await passwordHash(password, account.id)) {
            throw new Error("Email or password is incorrect.");
        }
        sessionStorage.setItem(ACCOUNT_KEY, account.id);
    },

    async signOut() {
        sessionStorage.removeItem(ACCOUNT_KEY);
    },

    async classes() {
        const data = read();
        const owner = signedInAccount(data)?.id;
        return owner ? data.classes.filter(course => course.owner === owner) : [];
    },

    async createClass({ code, name, semester, year, sections }) {
        const data = read();
        const owner = signedInAccount(data)?.id;
        if (!owner) throw new Error("Sign in to create a class.");
        if (hasClassConflict(data, { owner, code, year, semester })) {
            throw new Error("This course code already exists for that term.");
        }
        const course = { id: crypto.randomUUID(), owner, code, name, semester, year, sections };
        data.classes.push(course);
        save(data);
        return course;
    },

    async updateClass(classId, { name, code, semester, year, sectionChanges, additions }) {
        const data = read();
        const course = ownedClass(data, classId);
        if (sectionChanges.size !== course.sections.length ||
            course.sections.some(section => !sectionChanges.has(section))) {
            throw new Error("The section list changed. Reopen the class editor and try again.");
        }
        const sections = [...sectionChanges.values(), ...additions].filter(Boolean);
        if (!sections.length) throw new Error("Enter at least one section.");
        if (new Set(sections).size !== sections.length) throw new Error("Each section must have a unique ID.");
        if (hasClassConflict(data, { ...course, code, year, semester })) {
            throw new Error("This course code already exists for that term.");
        }
        const sessions = data.sessions.filter(session => session.classId === classId);
        if (sessions.some(session => !sectionChanges.get(session.section))) {
            throw new Error("A section with sessions must keep a section ID.");
        }

        for (const session of sessions) session.section = sectionChanges.get(session.section);
        Object.assign(course, { name, code, semester, year, sections });
        save(data);
        return course;
    },

    async sessions(classId, section) {
        const data = read();
        ownedClass(data, classId);
        return data.sessions.filter(session => session.classId === classId && (section === undefined || session.section === section));
    },

    async createSession({ classId, section, title, startsAt, expiresAt }) {
        const data = read();
        const course = ownedClass(data, classId);
        validateSessionWindow(data, course, { section, startsAt, expiresAt });
        const session = {
            id: newSessionId(data.sessions), displayId: crypto.randomUUID(), classId, section,
            title, startsAt, expiresAt, endedAt: null, records: [],
        };
        data.sessions.push(session);
        save(data);
        return session;
    },

    async updateSession(classId, sessionId, { title, schedule }) {
        const data = read();
        const course = ownedClass(data, classId);
        const session = data.sessions.find(item => item.classId === classId && item.id === sessionId);
        if (!session) throw new Error("This session is unavailable.");

        if (schedule) {
            if (status(session) !== "Upcoming") {
                throw new Error("This session has started. Reopen the editor to change its name.");
            }
            if (!(Date.parse(schedule.startsAt) > Date.now())) {
                throw new Error("Activation must be in the future.");
            }
            validateSessionWindow(data, course, { id: session.id, ...schedule });
            Object.assign(session, schedule);
        }
        session.title = title;
        save(data);
        return session;
    },

    async endSession(classId, sessionId) {
        let data = read();
        ownedClass(data, classId);
        let session = data.sessions.find(item => item.classId === classId && item.id === sessionId);
        if (!session || status(session) !== "Live") throw new Error("This session is no longer live.");
        await closeVerifiedQr(session.displayId);
        data = read();
        session = data.sessions.find(item => item.classId === classId && item.id === sessionId);
        session.endedAt ||= new Date().toISOString();
        save(data);
    },

    async lookup(classId, section, query) {
        const sessions = await service.sessions(classId, section);
        return sessions.flatMap(session => {
            const records = session.records.filter(record => same(record.referenceId, query));
            return same(session.id, query) || records.length ? [{ session, records }] : [];
        });
    },

    async downloadCsv(classId, sessionId) {
        const data = read();
        const course = ownedClass(data, classId);
        const session = data.sessions.find(item => item.classId === classId && item.id === sessionId);
        if (!session || status(session) !== "Past") throw new Error("CSV is available once the session ends.");
        const metadata = [session.id, session.title, course.code, session.section, session.startsAt, session.endedAt || session.expiresAt];
        const rows = [
            ["session_id", "session_name", "course", "section", "starts_at", "closed_at", "reference_id", "checked_in_at"],
            ...session.records.map(record => [...metadata, record.referenceId, record.checkedInAt]),
        ];
        if (!session.records.length) rows.push([...metadata, "", ""]);
        return new Blob([rows.map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
    },

    async publicSession(displayId, scannedSlot = null) {
        const data = read();
        const session = data.sessions.find(item => item.displayId === displayId);
        if (!session) return null;
        const course = data.classes.find(item => item.id === session.classId);
        const now = Date.now();
        const live = status(session, now) === "Live";
        const slot = qrSlot(session, now);
        const qrStartedAt = Date.parse(session.startsAt) + slot * QR_ROTATION_MS;
        const checkIn = new URL("../html/live.html", import.meta.url);
        checkIn.searchParams.set("checkin", displayId);
        checkIn.searchParams.set("slot", String(slot));
        return {
            title: session.title, course: course.code, section: session.section,
            canStartVerified: course.owner === signedInAccount(data)?.id,
            startsAt: session.startsAt, expiresAt: session.expiresAt, endedAt: session.endedAt,
            checkInUrl: live ? checkIn.href : null,
            qrStartedAt: live ? qrStartedAt : null,
            qrRefreshAt: live ? Math.min(Date.parse(session.expiresAt), qrStartedAt + QR_ROTATION_MS) : null,
            scanAccepted: live && acceptsScan(slot, scannedSlot),
        };
    },

    async demoCheckIn(displayId, receipt, scannedSlot) {
        const data = read();
        const session = data.sessions.find(item => item.displayId === displayId);
        const now = Date.now();
        if (!session || status(session, now) !== "Live") throw new Error("This session is closed.");
        const existing = session.records.find(record => record.referenceId === receipt);
        if (existing) return existing;
        if (!acceptsScan(qrSlot(session, now), scannedSlot)) {
            throw new Error("This QR code has expired. Scan the current code to check in.");
        }
        const record = { referenceId: crypto.randomUUID().slice(0, 8).toUpperCase(), checkedInAt: new Date().toISOString() };
        session.records.push(record);
        save(data);
        return record;
    },
};
