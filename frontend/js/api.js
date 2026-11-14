/*
    api.js: API program designed to provide frontend communication with the server.

    Purpose: A file of API functions that can be used by the frontend for any task that requires communication with the server, so that
    frontend files can call these and have necessary info converted into the HTTP request expected by the Express server.
    Usage:
    Routes: Defined in /docs/attendance-api.md
    Errors: Failed requests throw an Error with .status and .message
*/


// Helper to send one formatted request to the server.
// method: 'GET' | 'POST' | 'DELETE'
// body: object to send as JSON (omit for GET and DELETE)
// Returns the parsed JSON reply, or throws an Error if the server reports a failure.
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