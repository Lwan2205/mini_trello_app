const { db } = require('../config/db');

// POST /boards
const createBoard = async (req, res) => {
    try {
        const { name, description } = req.body || {};
        const ownerId = req.user.email;

        const ref = await db.collection('boards').add({
            name,
            description,
            ownerId,
            members: [ownerId],
            createdAt: Date.now(),
            updatedAt: Date.now(),
        });

        const data = { id: ref.id, name, description };
        return res.status(201).json(data);
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// GET /boards
const getBoards = async (req, res) => {
    try {
        const userId = req.user.email;
        const snap = await db.collection('boards')
            .where('members', 'array-contains', userId).get();

        const list = [];
        snap.forEach(doc => {
            const d = doc.data();
            list.push({ id: doc.id, name: d.name, description: d.description });
        });
        return res.json(list);
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// GET /boards/:id
const getBoardById = async (req, res) => {
    try {
        const { id } = req.params;
        const doc = await db.collection('boards').doc(id).get();
        if (!doc.exists) return res.status(404).json({ error: 'Board not found' });

        const d = doc.data();
        return res.json({ id: doc.id, name: d.name, description: d.description });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// PUT /boards/:id
const updateBoard = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body || {};
        const ref = db.collection('boards').doc(id);

        await ref.update({ name, description, updatedAt: Date.now() });
        const d = (await ref.get()).data();
        return res.json({ id, name: d.name, description: d.description });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// DELETE /boards/:id
const deleteBoard = async (req, res) => {
    try {
        const { id } = req.params;
        // Xoá kèm subcollections (cards/tasks) nếu cần => tuỳ bạn triển khai batch.
        await db.collection('boards').doc(id).delete();
        return res.status(204).send();
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// POST /boards/:boardId/invite
const inviteToBoard = async (req, res) => {
    try {
        const { boardId } = req.params;
        const {
            invite_id,
            board_owner_id,
            member_id,
            email_member,
            status = 'pending'
        } = req.body || {};

        // Lưu invite
        await db.collection('boards').doc(boardId)
            .collection('invites').doc(invite_id || undefined)
            .set({
                inviteId: invite_id || null,
                boardId,
                boardOwnerId: board_owner_id,
                memberId: member_id,
                email: email_member || null,
                status,
                createdAt: Date.now(),
            }, { merge: true });

        // (tuỳ chọn) gửi email ở đây …

        return res.json({ success: true });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// POST /boards/:boardId/cards/:cardId/invite/accept
// Khi accept: thêm member vào board.members và card.list_member
const acceptCardInvite = async (req, res) => {
    try {
        const { boardId, cardId } = req.params;
        const { invite_id, member_id, status } = req.body || {};
        if (!invite_id || !member_id || !status) {
            return res.status(400).json({ error: 'invite_id, member_id, status required' });
        }

        // cập nhật invite
        const inviteRef = db.collection('boards').doc(boardId)
            .collection('invites').doc(invite_id);
        await inviteRef.set({ status, respondedAt: Date.now() }, { merge: true });

        if (status === 'accepted') {
            // thêm vào board.members
            const boardRef = db.collection('boards').doc(boardId);
            const board = (await boardRef.get()).data() || {};
            const members = Array.isArray(board.members) ? board.members : [];
            if (!members.includes(member_id)) members.push(member_id);
            await boardRef.update({ members, updatedAt: Date.now() });

            // thêm vào card.list_member
            const cardRef = db.collection('boards').doc(boardId)
                .collection('cards').doc(cardId);
            const card = (await cardRef.get()).data() || {};
            const list_member = Array.isArray(card.list_member) ? card.list_member : [];
            if (!list_member.includes(member_id)) list_member.push(member_id);
            await cardRef.set({ list_member }, { merge: true });
        }

        return res.json({ success: true });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

module.exports = {
    createBoard,
    getBoards,
    getBoardById,
    updateBoard,
    deleteBoard,
    inviteToBoard,
    acceptCardInvite,
};
