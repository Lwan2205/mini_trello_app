const axios = require('axios');
const crypto = require('crypto');
const { db } = require('../config/db');
const { signAccessToken, signRefreshToken } = require("../utils/token");

const ACCESS_MAX_AGE = 15 * 60 * 1000;
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const cookieOpts = (ms) => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
    maxAge: ms,
});

// GET /auth/github
async function redirectToGitHub(req, res) {
    const redirectUri = process.env.GITHUB_CALLBACK_URL;
    const clientId = process.env.GITHUB_CLIENT_ID;
    const url = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=read:user,user:email,repo`;
    res.redirect(url);
}

// GET /auth/github/callback
async function gitHubCallback(req, res) {
    const code = req.query.code;
    const tokenRes = await axios.post(
        'https://github.com/login/oauth/access_token',
        {
            client_id: process.env.GITHUB_CLIENT_ID,
            client_secret: process.env.GITHUB_CLIENT_SECRET,
            code,
        },
        { headers: { Accept: 'application/json' } }
    );

    const ghAccessToken = tokenRes.data.access_token;

    const userRes = await axios.get('https://api.github.com/user', {
        headers: { Authorization: `Bearer ${ghAccessToken}` },
    });
    const emailRes = await axios.get('https://api.github.com/user/emails', {
        headers: { Authorization: `Bearer ${ghAccessToken}` },
    });
    const email = emailRes.data.find((e) => e.primary && e.verified)?.email || userRes.data.email;

    const userRef = db.collection('users').doc(email);
    const snap = await userRef.get();
    if (!snap.exists) {
        await userRef.set({
            email,
            name: userRes.data.name || userRes.data.login,
            provider: 'github',
            githubId: userRes.data.id,
            githubAccessToken: ghAccessToken, // Demo: lưu để gọi API. Prod: cân nhắc mã hoá/rotate.
            createdAt: Date.now(),
        });
    } else {
        await userRef.update({
            lastLoginAt: Date.now(),
            provider: 'github',
            githubId: userRes.data.id,
            name: userRes.data.name || userRes.data.login,
            githubAccessToken: ghAccessToken,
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

    // điều hướng về FE của bạn
    res.redirect('http://localhost:5173/home');
}

// GET /repositories/:repositoryId/github-info
// repositoryId dạng "owner/repo"
async function getRepositoryGithubInfo(req, res) {
    try {
        const { repositoryId } = req.params;
        const email = req.user?.email;
        if (!email) return res.status(401).json({ code: 'AUTH_REQUIRED' });

        const user = (await db.collection('users').doc(email).get()).data();
        if (!user?.githubAccessToken) {
            return res.status(400).json({ error: 'GitHub not connected' });
        }

        const [owner, repo] = repositoryId.split('/');
        if (!owner || !repo) {
            return res.status(400).json({ error: 'repositoryId must be "owner/repo"' });
        }

        const gh = axios.create({
            baseURL: 'https://api.github.com',
            headers: { Authorization: `Bearer ${user.githubAccessToken}` },
        });

        const [branches, pulls, issues, commits] = await Promise.all([
            gh.get(`/repos/${owner}/${repo}/branches?per_page=50`).then(r => r.data),
            gh.get(`/repos/${owner}/${repo}/pulls?state=all&per_page=50`).then(r => r.data),
            gh.get(`/repos/${owner}/${repo}/issues?state=all&per_page=50`).then(r => r.data),
            gh.get(`/repos/${owner}/${repo}/commits?per_page=50`).then(r => r.data),
        ]);

        const resp = {
            repositoryId,
            branches: branches.map(b => ({ name: b.name, lastCommitSha: b.commit?.sha })),
            pulls: pulls.map(p => ({ title: p.title, pullNumber: p.number })),
            issues: issues
                .filter(i => !i.pull_request) // tách issue khỏi PR
                .map(i => ({ title: i.title, issueNumber: i.number })),
            commits: commits.map(c => ({ sha: c.sha, message: c.commit?.message })),
        };

        return res.json(resp);
    } catch (e) {
        console.error(e);
        return res.status(500).json({ error: e.message });
    }
}

module.exports = {
    redirectToGitHub,
    gitHubCallback,
    getRepositoryGithubInfo,
};
