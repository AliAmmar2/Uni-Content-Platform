// Throw this anywhere in a request to send that status and message to the client.
class HttpError extends Error {
    constructor(status, message, details = {}) {
        super(message);
        this.status = status;
        this.details = details;
    }
}

module.exports = HttpError;
