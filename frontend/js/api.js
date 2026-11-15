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



const api = {
    
    /**
     * List all sessions for a course, including expired ones.
     * @param {string} courseId Course such as "CS498", lower case and spaces accepted.
     * @returns {Promise<Array>} Session objects, empty array if none returned.
     * @throws {Error} With .message and .status if server replied. 
     */
    getCourseSessions: function (courseId) {
        return sendRequest("GET", "/courses" + encodeURIComponent(courseId) + "/sessions");
    }

}