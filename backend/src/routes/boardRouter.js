const router = require('express').Router();
const { requireAuth } = require('../middlewares/requireAuth');
const { createBoard,
    getBoards,
    getBoardById,
    updateBoard,
    deleteBoard,
    inviteToBoard,
    acceptCardInvite } = require('../controller/board');
// const cardsRouter = require('./cards.routes');
const cardsRouter = require('./cardRoutes');

router.post('/boards', requireAuth, createBoard);
router.get('/boards', requireAuth, getBoards);
router.get('/boards/:id', requireAuth, getBoardById);
router.put('/boards/:id', requireAuth, updateBoard);
router.delete('/boards/:id', requireAuth, deleteBoard);

// invites
router.post('/boards/:boardId/invite', requireAuth, inviteToBoard);
router.post('/boards/:boardId/cards/:cardId/invite/accept', requireAuth, acceptCardInvite);

// mount cards
router.use('/boards/:boardId/cards', requireAuth, (req, res, next) => {
    req.boardId = req.params.boardId;
    next();
}, cardsRouter);

module.exports = router;
