// Express 5 sends every error thrown in a route here, so controllers need no try/catch.
module.exports = (err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err.name === "CastError") return res.status(400).json({message: "Invalid request"});
    if (err.name === "ValidationError") return res.status(400).json({message: err.message});
    if (err.code === 11000) return res.status(409).json({message: "Already exists"});
    if (err.status >= 400 && err.status < 500) {
        return res.status(err.status).json({message: err.message, ...err.details});
    }

    console.error(`${req.method} ${req.path}:`, err);
    res.status(500).json({message: "Internal server error"});
};
