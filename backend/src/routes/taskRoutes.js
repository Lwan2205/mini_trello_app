
const router = require('express').Router({ mergeParams: true });
const tasks = require('../controller/task');

// Middleware: gán req.cardId từ params
router.use((req, res, next) => {
    if (req.params.cardId) req.cardId = req.params.cardId;
    next();
});

// Tasks CRUD
router.get('/', tasks.listTasks);
router.post('/', tasks.createTask);
router.get('/:taskId', tasks.getTask);
router.put('/:taskId', tasks.updateTask);
router.delete('/:taskId', tasks.deleteTask);

// Assign
router.post('/:taskId/assign', tasks.assignMember);
router.get('/:taskId/assign', tasks.getAssignedMembers);
router.delete('/:taskId/assign/:memberId', tasks.removeAssignedMember);

// GitHub Attachments
router.post('/:taskId/github-attach', tasks.attachGithub);
router.get('/:taskId/github-attachments', tasks.listGithubAttachments);
router.delete('/:taskId/github-attachments/:attachmentId', tasks.deleteGithubAttachment);

module.exports = router;
