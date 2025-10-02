const { db } = require('../config/db');
const sendEmail = require('../utils/sendEmail');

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
        // Emit socket
        const io = req.app.get("io");
        io.emit("board:created", data);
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
        return res.json({ id: doc.id, name: d.name, description: d.description, members: d.members });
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
        // Emit socket
        const io = req.app.get("io");
        io.to(`board:${id}`).emit("board:updated", { id, name: d.name, description: d.description });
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
        // Emit socket
        const io = req.app.get("io");
        io.to(`board:${id}`).emit("board:deleted", { id });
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

        if (!email_member && !member_id) {
            return res.status(400).json({ error: 'email_member or member_id required' });
        }

        // lấy thông tin board để ghi vào email
        const boardSnap = await db.collection('boards').doc(boardId).get();
        if (!boardSnap.exists) return res.status(404).json({ error: 'Board not found' });
        const board = boardSnap.data();

        // tạo inviteId nếu chưa có
        const inviteId = invite_id || crypto.randomUUID();

        const payload = {
            inviteId,
            boardId,
            boardOwnerId: board_owner_id || null,
            memberId: member_id || email_member || null,
            email: email_member || null,
            status,
            createdAt: Date.now(),
        };

        // Lưu vào subcollection của board (để bạn tra cứu theo board)
        await db.collection('boards').doc(boardId)
            .collection('invites').doc(inviteId).set(payload, { merge: true });

        // Đồng thời lưu vào collection top-level để xử lý link trong email
        await db.collection('invites').doc(inviteId).set(payload, { merge: true });

        // Tạo link Accept/Decline
        const apiBase = process.env.API_BASE_URL || 'http://localhost:8000';
        const acceptUrl = `${apiBase}/invites/${inviteId}/accept`;
        const declineUrl = `${apiBase}/invites/${inviteId}/decline`;

        // Gửi mail (HTML đơn giản)
        if (email_member) {
            const subject = `You're invited to Board: ${board.name}`;
            const html = `
        <div style="font-family:Inter,Arial,sans-serif; line-height:1.6; color:#111">
          <h2>Invitation to join <strong>${board.name}</strong></h2>
          <p>${board_owner_id || 'A teammate'} invited you to collaborate on this board.</p>
          <p>
            <a href="${acceptUrl}" style="display:inline-block;padding:10px 16px;background:#16a34a;color:#fff;
              text-decoration:none;border-radius:10px;margin-right:8px">Accept</a>
            <a href="${declineUrl}" style="display:inline-block;padding:10px 16px;background:#ef4444;color:#fff;
              text-decoration:none;border-radius:10px">Decline</a>
          </p>
          <p>If the buttons don’t work, copy these links:</p>
          <p>Accept: ${acceptUrl}</p>
          <p>Decline: ${declineUrl}</p>
        </div>
      `;
            await sendEmail({ email: email_member, subject, html: html });
        }

        return res.json({ success: true, inviteId });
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
