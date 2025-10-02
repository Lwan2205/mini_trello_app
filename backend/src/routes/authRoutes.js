const express = require('express');
const { requestCode, verifyCode, redirectToGitHub, refeshAccessToken, gitHubBackUrl, logout, authMe } = require('../controller/auth');
const { requireAuth } = require("../middlewares/requireAuth");
const router = express.Router();

router.post('/request-code', requestCode);
router.post('/verify-code', verifyCode);
router.post('/logout', requireAuth, logout);
router.post('/refresh-token', refeshAccessToken);
router.get('/me', requireAuth, authMe);



// Github
router.get('/github', redirectToGitHub);
router.get('/github/callback', gitHubBackUrl);
module.exports = router;