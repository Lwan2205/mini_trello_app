const { verifyAccessToken } = require("../utils/tokens");

function requireAuth(req, res, next) {
    try {
        const token = req.cookies.at;
        if (!token) return res.status(401).json({ error: "Unauthorized" });
        const payload = verifyAccessToken(token);
        req.user = payload;
        next();
    } catch (e) {
        return res.status(401).json({ error: "Invalid or expired token" });
    }
}

module.exports = { requireAuth };
