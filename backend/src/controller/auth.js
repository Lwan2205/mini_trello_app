const express = require('express');
const crypto = require('crypto');
const { db } = require('../config/db');
const sendEmail = require('../utils/sendEmail');
const { signAccessToken, signRefreshToken } = require("../utils/token");
const { addMinutes } = require("date-fns");
const dotenv = require('dotenv');
const axios = require('axios');
const jwt = require('jsonwebtoken');
dotenv.config();

// thời lượng cookie
const ACCESS_MAX_AGE = 60 * 60 * 1000;
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
// cookie options gọn
const cookieOpts = (ms) => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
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


        const codeDoc = await db.collection("emailCodes").doc(email).get();
        if (!codeDoc.exists) return res.status(401).json({ error: "Code not found" });

        const { code: storedCode, expiresAt } = codeDoc.data();


        if (String(code) !== String(storedCode)) {
            return res.status(401).json({ error: "Invalid code" });
        }

        if (Date.now() > Number(expiresAt)) {
            return res.status(401).json({ error: "Code expired" });
        }

        await db.collection("emailCodes").doc(email).delete();


        const userRef = db.collection("users").doc(email);
        const snap = await userRef.get();
        if (!snap.exists) {
            await userRef.set({ email, createdAt: Date.now() });
        } else {
            await userRef.update({ lastLoginAt: Date.now() });
        }


        const payload = { sub: email, email };
        const accessToken = signAccessToken(payload);
        const refreshToken = signRefreshToken(payload);


        const rtHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
        await userRef.update({
            refreshTokenHash: rtHash,
            refreshTokenExpiresAt: Date.now() + REFRESH_MAX_AGE,
        });


        res.cookie("at", accessToken, cookieOpts(ACCESS_MAX_AGE));
        res.cookie("rt", refreshToken, cookieOpts(REFRESH_MAX_AGE));

        const userData = (await userRef.get()).data();
        res.json({ ok: true, user: { id: email, ...userData } });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
};
const logout = async (req, res) => {
    try {
        console.log('Logging out user...', req.user);
        const rt = req.cookies?.rt;
        const email = req.user?.email;
        if (email) {
            await db.collection('users').doc(email).update({
                refreshTokenHash: null,
                refreshTokenExpiresAt: null,
                lastLogoutAt: Date.now(),
            })
        };

        // if (rt) {
        //     // cố gắng decode để biết user nào đang đăng xuất
        //     try {
        //         const decoded = jwt.verify(rt, process.env.JWT_REFRESH_SECRET, {
        //             issuer: process.env.JWT_ISSUER,
        //             audience: process.env.JWT_AUDIENCE,
        //         });
        //         const email = decoded.sub;
        //         // xóa hash RT để vô hiệu hoá phiên hiện tại
        //         await db.collection('users').doc(email).update({
        //             refreshTokenHash: null,
        //             refreshTokenExpiresAt: null,
        //             lastLogoutAt: Date.now(),
        //         });
        //     } catch (err) {
        //         // token hỏng/hết hạn => vẫn tiếp tục clear cookie cho sạch
        //     }
        // }

        // Clear cookies (nhớ path '/'; secure/sameSite nên khớp môi trường)
        res.clearCookie('at', { path: '/' });
        res.clearCookie('rt', { path: '/' });

        return res.json({ message: 'Logged out' });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
};
const refeshAccessToken = async (req, res) => {
    try {
        const rt = req.cookies?.rt;
        if (!rt) return res.status(401).json({ error: "Unauthorized" });
        const decoded = jwt.verify(rt, process.env.JWT_REFRESH_SECRET);
        const email = decoded.sub;
        const userRef = db.collection('users').doc(email);
        const snap = await userRef.get();
        if (!snap.exists) return res.status(401).json({ error: "Unauthorized" });
        const payload = { sub: email, email };
        const newAT = signAccessToken(payload);
        res.cookie('at', newAT, cookieOpts(ACCESS_MAX_AGE));
        return res.json({ ok: true });
    } catch (e) {
        return res.status(401).json({ code: 'RT_REJECTED', message: 'Refresh failed' })
    }
}
async function authMe(req, res) {
    // requireAuth đã set req.user
    const email = req.user.email;
    const user = (await db.collection('users').doc(email).get()).data();
    return res.json({ email: user.email, name: user.name || email });
}
///GITHUB

const redirectToGitHub = async (req, res) => {
    const redirectUri = process.env.GITHUB_CALLBACK_URL;
    const clientId = process.env.GITHUB_CLIENT_ID;
    const url = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=user:email`;
    console.log('Redirecting to:', url);
    res.redirect(url);
}
const gitHubBackUrl = async (req, res) => {
    const code = req.query.code;


    const tokenRes = await axios.post(
        'https://github.com/login/oauth/access_token',
        {
            client_id: process.env.GITHUB_CLIENT_ID,
            client_secret: process.env.GITHUB_CLIENT_SECRET,
            code,
        },
        {
            headers: {
                Accept: 'application/json',
            },
        }
    );

    const accessToken = tokenRes.data.access_token;

    const userRes = await axios.get('https://api.github.com/user', {
        headers: { Authorization: `Bearer ${accessToken}` },
    });

    const emailRes = await axios.get('https://api.github.com/user/emails', {
        headers: { Authorization: `Bearer ${accessToken}` },
    });

    const email = emailRes.data.find((e) => e.primary && e.verified)?.email;

    console.log('✅ GitHub user:', {
        name: userRes.data.name,
        email,
    });
    const userRef = db.collection('users').doc(email);
    const snap = await userRef.get();
    if (!snap.exists) {
        await userRef.set({
            email,
            name: userRes.data.name || userRes.data.login,
            provider: 'github',
            githubId: userRes.data.id,
            createdAt: Date.now(),
        });
    } else {
        await userRef.update({
            lastLoginAt: Date.now(),
            provider: 'github',
            githubId: userRes.data.id,
            name: userRes.data.name || userRes.data.login,
        });
    }


    const payload = { sub: email, email };
    const at = signAccessToken(payload);
    const rt = signRefreshToken(payload);
    const rtHash = crypto.createHash('sha256').update(rt).digest('hex');

    await userRef.update({
        refreshTokenHash: rtHash,
        refreshTokenExpiresAt: Date.now() + REFRESH_MAX_AGE,
    });

    res.cookie('at', at, cookieOpts(ACCESS_MAX_AGE));
    res.cookie('rt', rt, cookieOpts(REFRESH_MAX_AGE));


    res.redirect('http://localhost:5173/home');
}


module.exports = { requestCode, verifyCode, logout, refeshAccessToken, redirectToGitHub, gitHubBackUrl, authMe };
