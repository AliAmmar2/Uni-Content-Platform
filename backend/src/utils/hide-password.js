// Schema option that keeps password hashes out of every JSON response.
module.exports = {
    toJSON: {
        transform: (doc, json) => {
            delete json.passwordHash;
            return json;
        }
    }
};
