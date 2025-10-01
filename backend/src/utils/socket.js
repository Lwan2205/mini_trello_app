const { Server } = require("socket.io");
const cookie = require("cookie");
const jwt = require("jsonwebtoken");

function initSocket(httpServer) {
    const io = new Server(httpServer, {
        cors: {
            origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
            credentials: true,
        },
    });

    // Xác thực đơn giản bằng Access Token trong cookie `at`
    io.use((socket, next) => {
        try {
            const cookies = cookie.parse(socket.request.headers.cookie || "");
            const at = cookies.at;
            if (!at) return next(new Error("No access token"));
            const dec = jwt.verify(at, process.env.JWT_ACCESS_SECRET);
            socket.user = { email: dec.email, sub: dec.sub };
            next();
        } catch (e) {
            next(new Error("Unauthorized"));
        }
    });

    io.on("connection", (socket) => {
        const email = socket.user?.email;
        if (email) socket.join(`user:${email}`);

        socket.on("joinBoard", (boardId) => socket.join(`board:${boardId}`));
        socket.on("leaveBoard", (boardId) => socket.leave(`board:${boardId}`));
    });

    return io;
}

module.exports = { initSocket };
