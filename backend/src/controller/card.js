const { db } = require('../config/db');


const listCards = async (req, res) => {
  try {
    const { boardId } = req.params;
    const snap = await db.collection('boards').doc(boardId)
      .collection('cards').get();

    const list = [];
    snap.forEach(doc => {
      list.push({ id: doc.id, ...doc.data() });
    });
    return res.json(list.map(c => ({
      id: c.id,
      name: c.name,
      description: c.description
    })));
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

// POST /boards/:boardId/cards
const createCard = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { name, description, createdAt } = req.body || {};
    const ref = await db.collection('boards').doc(boardId)
      .collection('cards').add({
        name, description,
        list_member: [],
        createdAt: createdAt || Date.now(),
        updatedAt: Date.now(),
      });

    const data = { id: ref.id, name, description };
    // Emit socket
    const io = req.app.get("io");
    io.to(`board:${boardId}`).emit("card:created", data);
    return res.status(201).json(data);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

// GET /boards/:boardId/cards/:id
const getCard = async (req, res) => {
  try {
    const { boardId, id } = req.params;
    const doc = await db.collection('boards').doc(boardId)
      .collection('cards').doc(id).get();
    if (!doc.exists) return res.status(404).json({ error: 'Card not found' });
    const d = doc.data();
    return res.json({ id: doc.id, name: d.name, description: d.description });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

// PUT /boards/:boardId/cards/:id
const updateCard = async (req, res) => {
  try {
    const { boardId, id } = req.params;
    const { name, description, params } = req.body || {};
    const ref = db.collection('boards').doc(boardId)
      .collection('cards').doc(id);

    await ref.set({ name, description, params, updatedAt: Date.now() }, { merge: true });
    const d = (await ref.get()).data();
    // Emit socket
    const io = req.app.get("io");
    io.to(`board:${boardId}`).emit("card:updated", { id, name: d.name, description: d.description });
    return res.json({ id, name: d.name, description: d.description });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

// DELETE /boards/:boardId/cards/:id
const deleteCard = async (req, res) => {
  try {
    const { boardId, id } = req.params;
    await db.collection('boards').doc(boardId).collection('cards').doc(id).delete();
    // Emit socket
    const io = req.app.get("io");
    io.to(`board:${boardId}`).emit("card:deleted", { id });
    return res.status(204).send();
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

// GET /boards/:boardId/cards/user/:user_id
// Trả thêm tasks_count, list_member, createdAt
const listCardsByUser = async (req, res) => {
  try {
    const { boardId, user_id } = req.params;

    const snap = await db.collection('boards').doc(boardId)
      .collection('cards')
      .where('list_member', 'array-contains', user_id)
      .get();

    const cards = [];
    for (const doc of snap.docs) {
      const card = { id: doc.id, ...doc.data() };
      // đếm tasks
      const tasksSnap = await db.collection('boards').doc(boardId)
        .collection('cards').doc(doc.id).collection('tasks').get();
      const tasks_count = tasksSnap.size;

      cards.push({
        id: card.id,
        name: card.name,
        description: card.description,
        tasks_count: String(tasks_count),
        list_member: card.list_member || [],
        createdAt: card.createdAt || null,
      });
    }

    return res.json(cards);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}

module.exports = {
  listCards,
  createCard,
  getCard,
  updateCard,
  deleteCard,
  listCardsByUser,
};
