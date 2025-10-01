// routes/cardRoutes.js
const router = require('express').Router({ mergeParams: true });
const {
    listCards,
    createCard,
    getCard,
    updateCard,
    deleteCard,
    listCardsByUser,
} = require('../controller/card');
const taskRoutes = require('./taskRoutes');

// Không cần requireAuth ở đây nếu đã đặt ở parent
router.get('/', listCards);
router.post('/', createCard);
router.get('/user/:user_id', listCardsByUser);
router.get('/:id', getCard);
router.put('/:id', updateCard);
router.delete('/:id', deleteCard);

// Mount tasks
router.use('/:cardId/tasks', (req, res, next) => {
    req.cardId = req.params.cardId;
    next();
}, taskRoutes);

module.exports = router;
