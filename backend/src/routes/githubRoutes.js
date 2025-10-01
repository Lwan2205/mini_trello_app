const router = require('express').Router();
const { requireAuth } = require('../middlewares/requireAuth');
const ctrl = require('../controller/github');

router.get('/auth/github', ctrl.redirectToGitHub);
router.get('/auth/github/callback', ctrl.gitHubCallback);

// repo info (cần đăng nhập hệ thống của bạn)
router.get('/repositories/:repositoryId/github-info', requireAuth, ctrl.getRepositoryGithubInfo);

module.exports = router;
