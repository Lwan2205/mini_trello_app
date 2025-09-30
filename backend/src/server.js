const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const cookieParser = require('cookie-parser');
const http = require("http");

dotenv.config();

const pingRoutes = require("./routes/ping");
const authRoutes = require("./routes/authRoutes");
const boardRoutes = require("./routes/boardRouter");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Health
app.get("/", (req, res) => res.json({ ok: true, service: "Express + Firestore" }));

// Routes
app.use("/", pingRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", boardRoutes);

// Server
const PORT = process.env.PORT || 4000;
const server = http.createServer(app);

server.listen(PORT, () => {
    console.log(`✅ API running at http://localhost:${PORT}`);
});
