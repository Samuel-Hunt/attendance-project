const columns = [
    { name: "UK_ID", label: "UK ID", maxLength: 20 },
    { name: "linkblue_id", label: "Linkblue ID", maxLength: 20 },
    { name: "first_name", label: "First name", maxLength: 50 },
    { name: "last_name", label: "Last name", maxLength: 50 },
];

function studentFrom(getField) {
    return Object.fromEntries(columns.map(({ name, label, maxLength }) => {
        const value = String(getField(name) ?? "").trim();
        if (!value || value.length > maxLength) {
            throw new Error(`${label} must contain 1 to ${maxLength} characters.`);
        }
        return [name, value];
    }));
}

export function parseRosterCsv(source) {
    const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const field = /("(?:[^"]|"")*"|[^",\n]*)(,|\n|$)/gy;
    const rows = [];
    let row = [];
    let offset = 0;
    while (offset < text.length) {
        field.lastIndex = offset;
        const match = field.exec(text);
        if (!match || field.lastIndex === offset) throw new Error(`Invalid CSV near row ${rows.length + 1}.`);
        const [, value, separator] = match;
        row.push(value.startsWith('"') ? value.slice(1, -1).replaceAll('""', '"') : value);
        offset = field.lastIndex;
        if (separator !== ",") {
            rows.push(row);
            row = [];
        }
    }
    if (row.length) rows.push([...row, ""]);
    const headings = (rows.shift() || []).map(value => value.trim().toLowerCase().replace(/[\s-]+/g, "_"));
    const indexes = new Map(columns.map(({ name }) => [name, headings.indexOf(name.toLowerCase())]));
    if ([...indexes.values()].includes(-1) || new Set(headings).size !== headings.length) {
        throw new Error("Use unique CSV headers that include UK_ID, linkblue_id, first_name, and last_name.");
    }
    const ids = new Set();
    const students = rows.flatMap((cells, index) => {
        if (cells.every(value => !value.trim())) return [];
        try {
            if (cells.length !== headings.length) throw new Error("The column count differs from the header.");
            const student = studentFrom(name => cells[indexes.get(name)]);
            const id = student.UK_ID.replace(/\s+/g, "");
            if (ids.has(id)) throw new Error("This UK ID appears more than once.");
            ids.add(id);
            return [student];
        } catch (error) {
            throw new Error(`CSV row ${index + 2}. ${error.message}`);
        }
    });
    if (!students.length) throw new Error("The CSV contains no student rows.");
    return students;
}

async function request(path, method = "GET", students) {
    const options = { method, cache: "no-store" };
    if (students) {
        options.body = JSON.stringify({ students });
        if (new TextEncoder().encode(options.body).length > 1_000_000) {
            throw new Error("The roster is too large. Split it into smaller CSV files.");
        }
        options.headers = { "Content-Type": "application/json" };
    }
    const response = await fetch(path, options);
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw new Error(data?.error || "Could not reach the roster service.");
    return data;
}

export function rosterPanel() {
    return `<div data-roster>
        <section class="panel">
            <h2>Section roster</h2>
            <p data-roster-context class="muted"></p>
            <div data-roster-list></div>
            <p data-roster-status role="status"></p>
        </section>
        <div class="roster-forms">
            <section class="panel">
                <h2>Add student</h2>
                <form data-roster-action="add">
                    <div class="field-grid">${columns.map(({ name, label, maxLength }) =>
                        `<label>${label}<input class="control" name="${name}" maxlength="${maxLength}" required></label>`).join("")}</div>
                    <small>Adding an existing UK ID updates that student's details.</small>
                    <button type="submit" class="button">Add to roster</button>
                </form>
            </section>
            <section class="panel">
                <h2>Import roster</h2>
                <form data-roster-action="import">
                    <label>CSV file<input class="control" name="csv" type="file" accept=".csv,text/csv" required></label>
                    <small>Use UK_ID, linkblue_id, first_name, and last_name as column headers. Import adds or updates students.</small>
                    <button type="submit" class="button">Import CSV</button>
                </form>
            </section>
        </div>
    </div>`;
}

function listItem(student) {
    const item = document.createElement("li");
    const details = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = `${student.first_name} ${student.last_name}`;
    const identifiers = document.createElement("p");
    identifiers.className = "muted";
    identifiers.textContent = `UK ID ${student.uk_id} · Linkblue ${student.linkblue_id}`;
    details.append(name, identifiers);
    const remove = document.createElement("button");
    remove.className = "button secondary danger";
    remove.type = "button";
    remove.dataset.removeStudent = student.uk_id;
    remove.setAttribute("aria-label", `Remove ${name.textContent}`);
    remove.textContent = "Remove";
    item.append(details, remove);
    return item;
}

export function mountRoster(root, courseCode, section) {
    const context = root.querySelector("[data-roster-context]");
    const status = root.querySelector("[data-roster-status]");
    const results = root.querySelector("[data-roster-list]");
    const course = courseCode.replace(/\s+/g, "").toUpperCase();
    const valid = course.length > 0 && course.length <= 20 && /^\d{3}$/.test(section);
    const path = `/courses/${encodeURIComponent(course)}/sections/${encodeURIComponent(section)}/roster`;
    context.textContent = `${courseCode} · Section ${section}`;
    let busy = false;

    const setBusy = value => {
        busy = value;
        for (const button of root.querySelectorAll("button")) button.disabled = value;
    };
    if (!valid) {
        setBusy(true);
        status.textContent = "Rosters require a course code of up to 20 characters and a three-digit section such as 001.";
        return;
    }

    async function refresh() {
        const students = await request(path);
        if (!students.length) {
            results.textContent = "No students are enrolled in this section.";
            return;
        }
        const list = document.createElement("ul");
        list.className = "roster-list";
        list.replaceChildren(...students.map(listItem));
        results.replaceChildren(list);
    }

    async function run(update) {
        if (busy) return;
        setBusy(true);
        status.textContent = update ? "Saving roster…" : "Loading roster…";
        try {
            const message = update ? await update() : "";
            try {
                await refresh();
                status.textContent = message;
            } catch (error) {
                status.textContent = message ? `${message} Reload the Roster tab to refresh the list.` : error.message;
            }
        } catch (error) {
            status.textContent = error.message;
        } finally {
            setBusy(false);
        }
    }

    root.addEventListener("submit", event => {
        event.preventDefault();
        const form = event.target;
        const fields = new FormData(form);
        run(async () => {
            let students;
            if (form.dataset.rosterAction === "import") {
                const file = fields.get("csv");
                if (!file?.size || file.size > 1_000_000) throw new Error("Choose a nonempty CSV smaller than 1 MB.");
                students = parseRosterCsv(await file.text());
            } else {
                students = [studentFrom(name => fields.get(name))];
            }
            const result = await request(path + "/bulk", "POST", students);
            form.reset();
            return `Processed ${result.total_students_processed} · Added ${result.added_students}`;
        });
    });

    root.addEventListener("click", event => {
        const button = event.target.closest("[data-remove-student]");
        if (!button || busy || !window.confirm("Remove this student from the selected section?")) return;
        run(async () => {
            await request(path + "/" + encodeURIComponent(button.dataset.removeStudent), "DELETE");
            return "Student removed from this section.";
        });
    });

    run();
}
