const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const cookieParser = require('cookie-parser');
const http = require("http");


dotenv.config();

const { initSocket } = require("./utils/socket");
;

const authRoutes = require("./routes/authRoutes");
const boardRoutes = require("./routes/boardRouter");
const invitesRouter = require("./routes/invitesRouter");
const githubRoutes = require("./routes/githubRoutes");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());


// Health
app.get("/", (req, res) => res.json({ ok: true, service: "Express + Firestore" }));

// Routes

app.use("/api/auth", authRoutes);
app.use("/api", boardRoutes);
app.use("/", invitesRouter);
app.use("/", githubRoutes);
// Server
const PORT = process.env.PORT || 4000;
const server = http.createServer(app);
const io = initSocket(server);
app.set("io", io)


server.listen(PORT, () => {
    console.log(`✅ API running at http://localhost:${PORT}`);
});
