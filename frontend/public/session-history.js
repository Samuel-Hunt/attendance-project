const historyForm = document.getElementById("sessionHistoryForm");
const courseIdInput = document.getElementById("historyCourseId");
const historyStatus = document.getElementById("sessionHistoryStatus");
const historyResults = document.getElementById("sessionHistoryResults");
const historyRows = document.getElementById("sessionHistoryRows");
const historySubmit = historyForm.querySelector("button[type=submit]");

const sessionDateFormat = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "medium"
});

historyForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (historySubmit.disabled) return;

    const courseId = courseIdInput.value.trim();
    historyResults.hidden = true;
    historyRows.replaceChildren();

    if (!courseId) {
        historyStatus.textContent = "Enter a course ID.";
        courseIdInput.focus();
        return;
    }

    historySubmit.disabled = true;
    courseIdInput.readOnly = true;
    historyStatus.textContent = `Loading sessions for ${courseId}…`;

    try {
        const response = await fetch(`/courses/${encodeURIComponent(courseId)}/sessions`);
        if (!response.ok) throw new Error(`Session lookup failed (${response.status})`);

        const sessions = await response.json();
        sessions.sort((first, second) => Date.parse(second.created_at) - Date.parse(first.created_at));

        for (const session of sessions) {
            const row = historyRows.insertRow();
            row.insertCell().textContent = session.session_id;
            row.insertCell().textContent = sessionDateFormat.format(new Date(session.created_at));
            row.insertCell().textContent = sessionDateFormat.format(new Date(session.expires_at));
        }

        historyResults.hidden = sessions.length === 0;
        historyStatus.textContent = sessions.length
            ? `Showing ${sessions.length} saved session(s) for ${courseId}. Times are local.`
            : `No saved sessions found for ${courseId}.`;
    } catch {
        historyStatus.textContent = "Could not load session history. Check the server connection and try again.";
    } finally {
        historySubmit.disabled = false;
        courseIdInput.readOnly = false;
    }
});
