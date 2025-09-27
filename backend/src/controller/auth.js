const express = require('express');
const crypto = require('crypto');
const { db } = require('../config/db');
const sendEmail = require('../utils/sendEmail');
const { signAccessToken, signRefreshToken } = require("../utils/token");
const { addMinutes } = require("date-fns");

// thời lượng cookie
const ACCESS_MAX_AGE = 15 * 60 * 1000;            // 15 phút
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60 * 1000;  // 7 ngày

// cookie options gọn
const cookieOpts = (ms) => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // FE khác origin -> 'none' + HTTPS
    path: '/',
    maxAge: ms,
});

// Send email with code
const requestCode = async (req, res) => {
    try {
        const { email } = req.body || {};
        if (!email) return res.status(400).json({ error: "Email required" });

        const code = String(Math.floor(100000 + Math.random() * 900000));
        const expiresAt = addMinutes(new Date(), 10).getTime();

        await db.collection("emailCodes").doc(email).set({ email, code, expiresAt });
        await sendEmail({
            email,
            subject: "Your verification code",
            message: `Your code is ${code}`,
        });

        res.json({ ok: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
};

const verifyCode = async (req, res) => {
    try {
        const { email, code } = req.body || {};
        if (!email || !code) {
            return res.status(400).json({ error: "Missing email or code" });
        }

        // Lấy OTP theo docId=email
        const codeDoc = await db.collection("emailCodes").doc(email).get();
        if (!codeDoc.exists) return res.status(401).json({ error: "Code not found" });

        const { code: storedCode, expiresAt } = codeDoc.data();

        // So sánh dạng chuỗi tránh lệch kiểu
        if (String(code) !== String(storedCode)) {
            return res.status(401).json({ error: "Invalid code" });
        }
        // Hết hạn: so sánh số cho rõ ràng
        if (Date.now() > Number(expiresAt)) {
            return res.status(401).json({ error: "Code expired" });
        }

        // Xoá code sau khi dùng
        await db.collection("emailCodes").doc(email).delete();

        // Tạo/lấy user: dùng docId=email để dễ tra trong Firestore
        const userRef = db.collection("users").doc(email);
        const snap = await userRef.get();
        if (!snap.exists) {
            await userRef.set({ email, createdAt: Date.now() });
        } else {
            await userRef.update({ lastLoginAt: Date.now() });
        }

        // Tạo cặp token
        const payload = { sub: email, email };
        const accessToken = signAccessToken(payload);     // ~15m
        const refreshToken = signRefreshToken(payload);   // ~7d

        // Hash refresh token và lưu trực tiếp trong users
        const rtHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
        await userRef.update({
            refreshTokenHash: rtHash,
            refreshTokenExpiresAt: Date.now() + REFRESH_MAX_AGE,
        });

        // Set cookie httpOnly
        res.cookie("at", accessToken, cookieOpts(ACCESS_MAX_AGE));
        res.cookie("rt", refreshToken, cookieOpts(REFRESH_MAX_AGE));

        const userData = (await userRef.get()).data();
        res.json({ ok: true, user: { id: email, ...userData } });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
};

module.exports = { requestCode, verifyCode };
