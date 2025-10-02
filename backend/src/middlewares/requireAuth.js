const { verifyAccessToken } = require("../utils/token");

function requireAuth(req, res, next) {

    try {
        const token = req.cookies.at;
        console.log('Verifying access token:', token);
        if (!token) return res.status(401).json({ error: "Unauthorized" });
        const payload = verifyAccessToken(token);
        req.user = payload;
        console.log('Authenticated user:', req.user.email);
        next();
    } catch (e) {
        return res.status(401).json({ error: "Invalid or expired token" });
    }
}

module.exports = { requireAuth };
