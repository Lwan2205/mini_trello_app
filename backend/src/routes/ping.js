const express = require("express");
const { db } = require("../config/db");

const router = express.Router();

router.get("/ping", async (req, res) => {
    try {
        const docRef = db.collection("pingTest").doc("latest");
        await docRef.set({ message: "pong", at: Date.now() });

        const snap = await docRef.get();
        res.json({ ok: true, data: snap.data() });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

module.exports = router;
