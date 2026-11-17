/*
    api.js: API program designed to provide frontend communication functions with the server.

    Usage: Functions provided under the api object, use methods to access the api functions.
           Ex: const sessions = await api.getCourseSessions("CS498");
    Routes: Defined in /docs/attendance-api.md
    Errors: Failed requests throw an Error with .status and .message
*/


/**
 * Helper to send one request to the server and return the parsed JSON reply.
 * Internal helper: pages should call api.something(...) instead.
 * @param {string} method "GET", "POST", or "DELETE".
 * @param {string} path Path such as "/students/12345678".
 * @param {object} [body] Data to send as JSON. Omit for GET and DELETE.
 * @returns {Promise<any>} The parsed reply body.
 * @throws {Error} With .message, and .status if the server replied with an error.
 */
async function sendRequest(method, path, body) {
    const options = { method: method, headers: {} };

    if (body !== undefined) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    const response = await fetch(path, options);
    const text = await response.text();
    
    let data = null;
    // Try to parse text body into JSON, data stays null if parse throws(expected for an HTML/empty body)
    try {
        data = JSON.parse(text);
    } catch (e) {
        data = null; // Redundant
    }

    // Function returns either valid data or throws and error with .status and .message.
    if (!response.ok) {
        let message = "Request failed with status " + response.status; // Fallback message if no error from specific route.
        if (data !== null && data.error) {
            message = data.error; 
        }
        const error = new Error(message);
        error.status = response.status
        throw error;
    }

    return data;
}


// API object holding funcs for the frontend.
/**
 * One attendance session, as returned by the server.
 * @typedef {object} Session
 * @property {number} session_serial_id Number the database assigns; used to delete a session.
 * @property {string} course_id Course such as "CS498".
 * @property {string} expires_at Time the session closes, as text (e.g. "2026-11-04T14:00:15.000Z").
 * @property {string} created_at Time the session was created, as text.
 * @property {string} session_id Text ID chosen by the frontend when the session was created.
 */
const api = {
    
    /**
     * List all sessions for a course, including expired ones.
     * @param {string} courseId Course such as "CS498" preferred, lower case and spaces accepted.
     * @returns {Promise<Session[]>} Array of Session objects, empty array if none returned.
     * @throws {Error} With .message and .status if server replied. 
     */
    getCourseSessions: function (courseId) {
        return sendRequest("GET", "/courses/" + encodeURIComponent(courseId) + "/sessions");
    },


    /**
     * Open a new attendance session for the course.
     * @param {string} courseId Course such as "CS498" preferred, lower case and spaces accepted.
     * @param {string} sessionId Generated ID for the session, must be unique. 
     * @param {number} [duration] Duration of the session in seconds, must be >0.
     * @returns {Promise<Session>} Returns the new Session object that was created.
     * @throws {Error} With .message and .status if server replied.
     */
    createSession: function (courseId, sessionId, durationSeconds) {
        const body = {
            course_id: courseId,
            session_id: sessionId
        };
        if (durationSeconds !== undefined) {
            body.durationSeconds = durationSeconds;
        }
        return sendRequest("POST", "/attendance_sessions", body);
    }
}
