import { mountRoster, rosterPanel } from "./roster.js";
import { service, status } from "./service.js";
import { prepareVerifiedQr } from "./verified-qr.js";

const app = document.querySelector("#app");
const accountBar = document.querySelector("#account");
const dialog = document.querySelector("#confirm");
const semesters = ["Spring", "Summer", "Fall", "Winter"];
const sections = new Map();
const filters = { year: "", term: "", sort: "new" };
const encode = encodeURIComponent;
const date = value => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "medium" });
const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);
const formError = '<p class="error" data-error role="alert"></p>';
let generation = 0;

function options(values, selected) {
    return values.map(value => `<option${String(value) === String(selected) ? " selected" : ""}>${escape(value)}</option>`).join("");
}

function route() {
    const [page, id, view, sessionId] = location.hash.slice(1).split("/");
    return { page, id, view: view || "overview", sessionId };
}

function navigate(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
}

function authPage(signUp) {
    const override = service.authMode === "override";
    signUp = signUp && !override;
    return `<section class="auth panel">
        <p class="eyebrow">Professor portal</p>
        <h1>${signUp ? "Create an account" : "Sign in to AttendMe"}</h1>
        <p class="muted">${override ? "Sign in with the configured demo account." : "This demo saves accounts and attendance on this browser. Use a demo password."}</p>
        <form data-form="${signUp ? "signup" : "signin"}">
            ${signUp ? '<label>Name<input class="control" name="name" required maxlength="80" autocomplete="name"></label>' : ""}
            <label>Email<input class="control" type="email" name="email" required maxlength="254" autocomplete="email"></label>
            <label>Password<input class="control" type="password" name="password" required ${signUp ? 'minlength="8" autocomplete="new-password"' : 'autocomplete="current-password"'}></label>
            ${formError}
            <button class="button" type="submit">${signUp ? "Create account" : "Sign in"}</button>
        </form>
        ${override ? "" : `<p>${signUp ? 'Already have an account? <a href="#signin">Sign in</a>' : 'New here? <a href="#signup">Create an account</a>'}</p>`}
    </section>`;
}

function classList(courses) {
    const years = [...new Set(courses.map(course => course.year))].sort((a, b) => b - a);
    const filtered = courses.filter(course =>
        (!filters.year || String(course.year) === filters.year) &&
        (!filters.term || course.semester === filters.term)
    ).sort((a, b) => {
        const term = b.year - a.year || semesters.indexOf(b.semester) - semesters.indexOf(a.semester);
        if (filters.sort === "old") return -term || a.code.localeCompare(b.code);
        if (filters.sort === "code") return a.code.localeCompare(b.code) || term;
        return term || a.code.localeCompare(b.code);
    });
    return `<div class="heading"><div><p class="eyebrow">Professor portal</p><h1>My classes</h1><p class="muted">Choose a class to manage its attendance sessions.</p></div>
        <a class="button" href="#new-class">Create class</a></div>
        <div class="filters" aria-label="Filter classes">
            <label>Year<select class="control" data-filter="year"><option value="">All years</option>${options(years, filters.year)}</select></label>
            <label>Semester<select class="control" data-filter="term"><option value="">All semesters</option>${options(semesters, filters.term)}</select></label>
            <label>Sort<select class="control" data-filter="sort">
                <option value="new" ${filters.sort === "new" ? "selected" : ""}>Newest term</option>
                <option value="old" ${filters.sort === "old" ? "selected" : ""}>Oldest term</option>
                <option value="code" ${filters.sort === "code" ? "selected" : ""}>Course code</option>
            </select></label>
        </div>
        <div class="cards">${filtered.map(course => `<a class="panel course" href="#class/${encode(course.id)}">
            <span class="pill">${escape(course.semester)} ${escape(course.year)}</span>
            <h2>${escape(course.code)}</h2><p>${escape(course.name)}</p>
            <span class="muted">${course.sections.length} ${course.sections.length === 1 ? "section" : "sections"}</span>
        </a>`).join("") || `<div class="empty">${courses.length ? "No classes match these filters." : "Your classes will appear here after you create one."}</div>`}</div>`;
}

function classForm(course) {
    const back = course ? `#class/${encode(course.id)}` : "#classes";
    const heading = course ? "Edit class" : "Create a class";
    const submit = course ? "Save changes" : "Create class";
    const existingSections = course ? `<fieldset><legend>Existing sections</legend>
        <div class="field-grid">${course.sections.map((section, index) => `<label>Section ${escape(section)}
            <input class="control" name="section-${index}" data-original-section="${escape(section)}" value="${escape(section)}" maxlength="200">
        </label>`).join("")}</div>
        <small>Rename a section to update its sessions. Clear a section ID to remove an empty section.</small>
    </fieldset>` : "";
    return `<a class="back" href="${back}">← ${course ? "Class overview" : "My classes"}</a><section class="panel form-panel">
        <h1>${heading}</h1>
        <form data-form="${course ? "edit-class" : "class"}">
            <div class="field-grid"><label>Course code<input class="control" name="code" value="${escape(course?.code)}" placeholder="Course ID" required maxlength="24"></label>
            <label>Class name<input class="control" name="name" value="${escape(course?.name)}" required maxlength="100"></label>
            <label>Semester<select class="control" name="semester" required>${options(semesters, course?.semester || "Fall")}</select></label>
            <label>Year<input class="control" name="year" type="number" min="1900" max="9999" value="${escape(course?.year ?? new Date().getFullYear())}" required></label></div>
            ${existingSections}
            <label>${course ? "Add sections" : "Sections"}<input class="control" name="sections" placeholder="001, 002" ${course ? "" : "required"} maxlength="200"><small>Separate section IDs with commas.</small></label>
            ${formError}<div class="actions"><button class="button">${submit}</button><a class="button secondary" href="${back}">Cancel</a></div>
        </form>
    </section>`;
}

function createSessionPage() {
    return `<section class="panel form-panel"><h2>Create attendance session</h2>
        <form data-form="session">
            <label>Session name<input class="control" name="title" placeholder="Week 1 lecture" required maxlength="100"></label>
            <div class="field-grid"><label>Activation<select class="control" name="startMode"><option value="now">Start now</option><option value="scheduled">Schedule for later</option></select></label>
            <label id="start-time" hidden>Activation date and time<input class="control" disabled name="startAt" type="datetime-local" step="1" required></label>
            <label>Expiration<select class="control" name="expiryMode">
                <option value="300">5 minutes after activation</option><option value="600" selected>10 minutes after activation</option>
                <option value="900">15 minutes after activation</option><option value="1800">30 minutes after activation</option>
                <option value="3600">1 hour after activation</option><option value="duration">Custom duration</option>
                <option value="absolute">Exact date and time</option>
            </select></label>
            <label id="end-time" hidden>Expiration date and time<input class="control" disabled name="expireAt" type="datetime-local" step="1" required></label></div>
            <fieldset id="duration" hidden><legend>Time after activation</legend><div class="field-grid duration">
                <label>Hours<input class="control" disabled name="hours" type="number" min="0" max="9999" value="0" required></label>
                <label>Minutes<input class="control" disabled name="minutes" type="number" min="0" max="59" value="10" required></label>
                <label>Seconds<input class="control" disabled name="seconds" type="number" min="0" max="59" value="0" required></label>
            </div></fieldset>
            <small class="muted">Dates and times use your browser’s time zone.</small>
            ${formError}<div class="actions"><button class="button">Create session</button></div>
        </form>
    </section>`;
}

function sessionView(session) {
    const state = status(session);
    return state === "Upcoming" ? "upcoming" : state === "Live" ? "live" : "history";
}

function localDateTime(value) {
    const time = new Date(value);
    return new Date(time.getTime() - time.getTimezoneOffset() * 60000).toISOString().slice(0, -1);
}

function editSessionPage(course, session) {
    const back = `#class/${encode(course.id)}/${sessionView(session)}`;
    return `<a class="back" href="${back}">← Sessions</a><section class="panel form-panel"><h1>Edit session</h1>
        <form data-form="edit-session">
            <label>Session name<input class="control" name="title" value="${escape(session.title)}" required maxlength="100"></label>
            ${status(session) === "Upcoming" ? `<div class="field-grid">
                <label>Section<select class="control" name="sessionSection">${options(course.sections, session.section)}</select></label>
                <label>Activation date and time<input class="control" name="startAt" type="datetime-local" step="0.001" value="${localDateTime(session.startsAt)}" required></label>
                <label>Expiration date and time<input class="control" name="expireAt" type="datetime-local" step="0.001" value="${localDateTime(session.expiresAt)}" required></label>
            </div><small class="muted">Dates and times use your browser’s time zone.</small>` : ""}
            ${formError}<div class="actions"><button class="button">Save changes</button><a class="button secondary" href="${back}">Cancel</a></div>
        </form>
    </section>`;
}

function sessionSearch(courseId) {
    return `<label class="session-search">Search by session ID
        <input class="control" type="search" data-session-search="${escape(courseId)}" maxlength="50">
    </label>`;
}

function filterSessionLists(input) {
    const query = input.value.trim().toLowerCase();
    for (const list of app.querySelectorAll("[data-session-list]")) {
        const rows = list.querySelectorAll("[data-session-id]");
        let visible = false;
        for (const row of rows) {
            row.hidden = !row.dataset.sessionId.toLowerCase().includes(query);
            if (!row.hidden) visible = true;
        }
        const empty = list.querySelector("[data-no-session-matches]");
        if (empty) empty.hidden = rows.length === 0 || visible;
    }
}

app.addEventListener("input", ({ target }) => {
    if (target.hasAttribute("data-session-search")) filterSessionLists(target);
});

function sessionList(sessions, view, href) {
    return `<div class="session-list" data-session-list>${sessions.map(session => `<article class="session-row" data-session-id="${escape(session.id)}">
        <div><h3>${escape(session.title)}</h3><p class="muted">${date(session.startsAt)} → ${date(session.endedAt || session.expiresAt)}</p>
        <p class="session-id">ID ${escape(session.id)}</p></div>
        <div class="actions"><a class="button secondary" href="${href(`edit-session/${encode(session.id)}`)}">Edit session</a>
        ${view === "history" ? `<button type="button" class="button secondary" data-download="${escape(session.id)}">Download CSV</button>` : ""}</div>
    </article>`).join("") || `<div class="empty">No ${view === "history" ? "past" : "upcoming"} sessions for this section.</div>`}<p class="empty" data-no-session-matches role="status" hidden>No sessions match this ID.</p></div>`;
}

function livePanel(active, href) {
    if (!active) return '<div class="empty">No active session for this section.</div>';
    return `<article class="session-row"><div><span class="pill live" data-countdown="${escape(active.expiresAt)}">Live</span>
        <h3>${escape(active.title)}</h3><p class="muted">Closes ${date(active.expiresAt)}</p>
        <p class="session-id">ID ${escape(active.id)}</p></div>
        <div class="actions"><a class="button secondary" href="${href(`edit-session/${encode(active.id)}`)}">Edit session</a>
        <button class="button" type="button" data-display="${escape(active.displayId)}">Open QR display</button>
        <button type="button" class="button secondary danger" data-end="${escape(active.id)}">End session</button></div></article>`;
}

function workspace(course, section, sessions, view) {
    const now = Date.now();
    const active = sessions.find(session => status(session, now) === "Live");
    const upcoming = sessions.filter(session => status(session, now) === "Upcoming").sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
    const past = sessions.filter(session => status(session, now) === "Past").sort((a, b) => Date.parse(b.endedAt || b.expiresAt) - Date.parse(a.endedAt || a.expiresAt));
    const href = name => `#class/${encode(course.id)}/${name}`;
    const nav = [["overview", "Overview"], ["roster", "Roster"], ["create", "Create session"], ["upcoming", "Upcoming"], ["history", "History"], ["live", "Live"]];
    const overview = `<div class="overview-grid">
        <section class="panel"><h2>Current session</h2>${livePanel(active, href)}</section>
        <section class="panel"><h2>Upcoming session</h2>${upcoming.length
            ? `<h3>${escape(upcoming[0].title)}</h3><p class="muted">${date(upcoming[0].startsAt)}</p>`
            : '<p class="muted">No upcoming sessions for this section.</p>'}
            <a href="${href("upcoming")}">View upcoming sessions →</a></section>
        </div>`;
    const views = {
        overview,
        roster: rosterPanel(),
        create: createSessionPage(),
        upcoming: `<section class="panel"><h2>Upcoming sessions</h2>${sessionSearch(course.id)}${sessionList(upcoming, "upcoming", href)}</section>`,
        history: `<section class="panel"><h2>Session history</h2>${sessionSearch(course.id)}${sessionList(past, "history", href)}</section>
            <section class="panel"><h2>Saved course sessions</h2>
                <form data-form="saved-sessions" data-course="${escape(course.code)}">
                    <button type="submit" class="button secondary">Load saved sessions</button>
                    ${formError}
                </form>
                <div data-results data-session-list aria-live="polite"></div>
            </section>`,
        live: `<section class="panel"><h2>Live session</h2>${livePanel(active, href)}</section>`,
    };
    return `<a class="back" href="#classes">← My classes</a>
        <div class="heading"><div><p class="eyebrow">${escape(course.semester)} ${escape(course.year)}</p>
        <h1>${escape(course.code)}</h1><p class="muted">${escape(course.name)}</p></div>
        <div class="actions">
            <label>Section<select class="control" data-section>${options(course.sections, section)}</select></label>
            <a class="button secondary" href="${href("edit-class")}">Edit class</a>
        </div></div>
        <div class="class-navigation">
            <nav class="tabs" aria-label="Class navigation">${nav.map(([id, label]) =>
                `<a href="${href(id)}" ${id === view ? 'aria-current="page"' : ""}>${label}${id === "live" && active ? ' <span class="dot" aria-label="active"></span>' : ""}</a>`).join("")}</nav>
            <form class="class-search" role="search" aria-label="Quick search" data-form="lookup">
                <label>Quick search<input class="control" type="search" name="query" placeholder="Session or student reference ID" required maxlength="100"></label>
                <button type="submit" class="button secondary">Search</button>
                ${formError}
            </form>
            <div class="class-search-results" data-lookup-results aria-live="polite"></div>
        </div>
        <p id="workspace-message" class="error" role="status"></p>
        ${Object.hasOwn(views, view) ? views[view] : overview}`;
}

let currentSection;
let nextTransition = Infinity;
async function render({ focus = false } = {}) {
    const request = ++generation;
    let markup;
    let roster;
    try {
        const account = await service.account();
        const { page, id, view, sessionId } = route();
        let transition = Infinity;
        let section;
        if (!account) markup = authPage(page === "signup");
        else if (page === "new-class") markup = classForm();
        else {
            const courses = await service.classes();
            const course = page === "class" && courses.find(item => item.id === id);
            if (!course) markup = classList(courses);
            else if (view === "edit-class") markup = classForm(course);
            else if (view === "edit-session") {
                const session = (await service.sessions(id)).find(item => item.id === sessionId);
                if (!session) throw new Error("This session is unavailable.");
                section = session.section;
                if (request !== generation) return;
                sections.set(id, section);
                markup = editSessionPage(course, session);
            } else {
                const selected = sections.get(id);
                section = course.sections.includes(selected) ? selected : course.sections[0];
                const sessions = await service.sessions(id, section);
                const now = Date.now();
                for (const session of sessions) {
                    const state = status(session, now);
                    if (state === "Upcoming") transition = Math.min(transition, Date.parse(session.startsAt));
                    if (state === "Live") transition = Math.min(transition, Date.parse(session.expiresAt));
                }
                markup = workspace(course, section, sessions, view);
                if (view === "roster") roster = { code: course.code, section };
            }
        }
        if (request !== generation) return;
        accountBar.innerHTML = account ? `<span>${escape(account.name)}</span><button class="button secondary" type="button" id="sign-out">Sign out</button>` : "";
        currentSection = section;
        nextTransition = transition;
    } catch (error) {
        if (request !== generation) return;
        markup = `<p class="error" role="alert">${escape(error.message)}</p>`;
    }
    const previousSearch = app.querySelector("[data-session-search]");
    app.innerHTML = markup;
    const search = app.querySelector("[data-session-search]");
    if (search && previousSearch?.dataset.sessionSearch === search.dataset.sessionSearch) {
        search.value = previousSearch.value;
        filterSessionLists(search);
    }
    if (roster) mountRoster(app.querySelector("[data-roster]"), roster.code, roster.section);
    if (focus) app.focus();
}

function toggleField(id, show) {
    const field = document.getElementById(id);
    field.hidden = !show;
    field.querySelectorAll("input").forEach(input => { input.disabled = !show; });
}

app.addEventListener("change", ({ target }) => {
    if (target.dataset.filter) {
        const filter = target.dataset.filter;
        filters[filter] = target.value;
        render().then(() => app.querySelector(`[data-filter="${filter}"]`)?.focus());
    } else if (target.hasAttribute("data-section")) {
        sections.set(route().id, target.value);
        render().then(() => app.querySelector("[data-section]")?.focus());
    } else if (target.name === "startMode") {
        toggleField("start-time", target.value === "scheduled");
    } else if (target.name === "expiryMode") {
        toggleField("end-time", target.value === "absolute");
        toggleField("duration", target.value === "duration");
    }
});

function required(value, label) {
    if (!value) throw new Error(`${label} is required.`);
    return value;
}

app.addEventListener("submit", async event => {
    const form = event.target;
    if (!form.dataset.form) return;
    event.preventDefault();
    const button = form.querySelector("button[type=submit], button");
    const error = form.querySelector("[data-error]");
    const fields = new FormData(form);
    const field = name => String(fields.get(name) ?? "").trim();
    const { id, sessionId } = route();
    const section = currentSection;
    button.disabled = true;
    error.textContent = "";
    try {
        switch (form.dataset.form) {
            case "signin":
                await service.signIn({ email: field("email"), password: fields.get("password") });
                navigate("#classes");
                break;
            case "signup":
                await service.signUp({ name: required(field("name"), "Name"), email: field("email"), password: fields.get("password") });
                navigate("#classes");
                break;
            case "class":
            case "edit-class": {
                const details = {
                    name: required(field("name"), "Class name"), code: required(field("code"), "Course code").toUpperCase(),
                    semester: field("semester"), year: Number(field("year")),
                };
                const additions = [...new Set(field("sections").split(",").map(value => value.trim()).filter(Boolean))];
                let course;
                if (form.dataset.form === "edit-class") {
                    const sectionChanges = new Map([...form.querySelectorAll("[data-original-section]")]
                        .map(input => [input.dataset.originalSection, field(input.name)]));
                    course = await service.updateClass(id, { ...details, sectionChanges, additions });
                    const selected = sectionChanges.get(sections.get(id));
                    if (selected) sections.set(id, selected);
                    else sections.delete(id);
                } else {
                    if (!additions.length) throw new Error("Enter at least one section.");
                    course = await service.createClass({ ...details, sections: additions });
                }
                navigate(`#class/${encode(course.id)}`);
                break;
            }
            case "edit-session": {
                const schedule = fields.has("startAt") ? {
                    section: field("sessionSection"),
                    startsAt: new Date(field("startAt")).toISOString(),
                    expiresAt: new Date(field("expireAt")).toISOString(),
                } : undefined;
                const session = await service.updateSession(id, sessionId, {
                    title: required(field("title"), "Session name"), schedule,
                });
                sections.set(id, session.section);
                navigate(`#class/${encode(id)}/${sessionView(session)}`);
                break;
            }
            case "session": {
                const start = field("startMode") === "scheduled" ? new Date(field("startAt")) : new Date();
                if (field("startMode") === "scheduled" && !(start.getTime() > Date.now())) {
                    throw new Error("Scheduled activation must be in the future.");
                }
                const mode = field("expiryMode");
                const seconds = mode === "duration"
                    ? Number(field("hours")) * 3600 + Number(field("minutes")) * 60 + Number(field("seconds"))
                    : Number(mode);
                const expires = mode === "absolute" ? new Date(field("expireAt")) : new Date(start.getTime() + seconds * 1000);
                if (!(expires > start)) throw new Error("Enter an expiration after activation.");
                const session = await service.createSession({
                    classId: id, section, title: required(field("title"), "Session name"),
                    startsAt: start.toISOString(), expiresAt: expires.toISOString(),
                });
                const live = status(session) === "Live";
                navigate(`#class/${encode(id)}/${live ? "live" : "upcoming"}`);
                if (live) promptDisplay(session.displayId);
                break;
            }
            case "saved-sessions": {
                const container = form.parentElement.querySelector("[data-results]");
                container.textContent = "Loading saved sessions…";
                try {
                    const sessions = await api.getCourseSessions(form.dataset.course);
                    container.innerHTML = sessions.map(session => `<article class="lookup-result" data-session-id="${escape(session.session_id)}">
                        <h3>Session ${escape(session.session_id)}</h3>
                        ${session.section_number ? `<p>Section ${escape(session.section_number)}</p>` : ""}
                        <p class="muted">${date(session.created_at)} → ${date(session.expires_at)}</p>
                    </article>`).join("") || '<p class="muted">No saved sessions for this course.</p>';
                    container.insertAdjacentHTML("beforeend", '<p class="muted" data-no-session-matches hidden>No saved sessions match this ID.</p>');
                    const search = app.querySelector("[data-session-search]");
                    if (container.isConnected && search) filterSessionLists(search);
                } catch {
                    container.textContent = "";
                    throw new Error("Could not load saved sessions. Check the AttendMe server and try again.");
                }
                break;
            }
            case "lookup": {
                const results = await service.lookup(id, section, required(field("query"), "Search term"));
                const container = form.parentElement.querySelector("[data-lookup-results]");
                container.innerHTML = results.map(({ session, records }) => `<article class="lookup-result">
                    <h3>${escape(session.title)} · ${status(session)}</h3><p class="session-id">ID ${escape(session.id)}</p>
                    ${records.map(record => `<p>Reference ${escape(record.referenceId)} · ${date(record.checkedInAt)}</p>`).join("")}</article>`).join("")
                    || '<p class="muted">No matching session or student reference in this section.</p>';
                break;
            }
        }
    } catch (problem) {
        error.textContent = problem.message;
    } finally {
        button.disabled = false;
    }
});

function confirmAction(title, description, label, action) {
    dialog.querySelector("h2").textContent = title;
    dialog.querySelector("p").textContent = description;
    const proceed = dialog.querySelector('[value="proceed"]');
    proceed.textContent = label;
    proceed.hidden = false;
    dialog.querySelector("#display-link").hidden = true;
    dialog.returnValue = "";
    dialog.addEventListener("close", async () => {
        if (dialog.returnValue !== "proceed") return;
        try {
            await action();
        } catch (error) {
            showWorkspaceError(error);
        }
    }, { once: true });
    dialog.showModal();
}

function promptDisplay(displayId) {
    prepareVerifiedQr(displayId);
    const url = new URL("../html/live.html", import.meta.url);
    url.searchParams.set("display", displayId);
    const link = dialog.querySelector("#display-link");
    link.href = url.href;
    link.hidden = false;
    dialog.querySelector('[value="proceed"]').hidden = true;
    dialog.querySelector("h2").textContent = "Open student QR display?";
    dialog.querySelector("p").textContent = "The display opens in a separate tab. You can manage the session here.";
    dialog.showModal();
}

dialog.querySelector("#display-link").addEventListener("click", () => dialog.close());

function showWorkspaceError(error) {
    const message = document.querySelector("#workspace-message");
    if (message) message.textContent = error.message;
}

app.addEventListener("click", async event => {
    const button = event.target.closest("button");
    if (!button) return;
    const { id } = route();
    const { display, end, download } = button.dataset;
    if (display) promptDisplay(display);
    if (end) confirmAction("End this session?", "The QR display will close and the session will move to history.", "End session", async () => {
        await service.endSession(id, end);
        navigate(`#class/${encode(id)}/history`);
    });
    if (download) {
        button.disabled = true;
        try {
            const url = URL.createObjectURL(await service.downloadCsv(id, download));
            const link = document.createElement("a");
            link.href = url;
            link.download = `attendance-${download}.csv`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 30000);
        } catch (error) {
            showWorkspaceError(error);
        } finally {
            button.disabled = false;
        }
    }
});

accountBar.addEventListener("click", async event => {
    if (event.target.id !== "sign-out") return;
    await service.signOut();
    sections.clear();
    Object.assign(filters, { year: "", term: "", sort: "new" });
    navigate("#signin");
});

addEventListener("hashchange", () => render({ focus: true }));
setInterval(() => {
    const now = Date.now();
    if (now >= nextTransition && !["create", "roster"].includes(route().view)) {
        nextTransition = Infinity;
        render();
    }
    const countdown = app.querySelector("[data-countdown]");
    if (countdown) {
        const seconds = Math.max(0, Math.ceil((Date.parse(countdown.dataset.countdown) - now) / 1000));
        countdown.textContent = `Live · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} left`;
    }
}, 1000);
render();
