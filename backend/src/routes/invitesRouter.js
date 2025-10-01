const router = require('express').Router();
const { acceptByLink, declineByLink } = require('../controller/invites');

// các link trong email là GET, không bắt buộc đăng nhập
router.get('/invites/:inviteId/accept', acceptByLink);
router.get('/invites/:inviteId/decline', declineByLink);

module.exports = router;
