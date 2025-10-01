const { db } = require('../config/db');

async function acceptByLink(req, res) {
  try {
    const { inviteId } = req.params;
    const doc = await db.collection('invites').doc(inviteId).get();
    if (!doc.exists) return res.status(404).send('Invite not found');

    const inv = doc.data();
    // Idempotent: nếu đã có trạng thái, vẫn emit để FE đồng bộ
    if (inv.status === 'accepted') {
      emitInvite(req, { ...inv, inviteId }, 'accepted');
      return redirectOk(res, 'accepted', inv.boardId, inviteId);
    }
    if (inv.status === 'declined') {
      emitInvite(req, { ...inv, inviteId }, 'declined');
      return redirectOk(res, 'declined', inv.boardId, inviteId);
    }

    // cập nhật trạng thái
    await db.collection('invites').doc(inviteId)
      .set({ status: 'accepted', respondedAt: Date.now() }, { merge: true });
    await db.collection('boards').doc(inv.boardId)
      .collection('invites').doc(inviteId)
      .set({ status: 'accepted', respondedAt: Date.now() }, { merge: true });

    // thêm member vào board.members
    const boardRef = db.collection('boards').doc(inv.boardId);
    const boardSnap = await boardRef.get();
    if (!boardSnap.exists) return res.status(404).send('Board not found');

    const board = boardSnap.data() || {};
    const members = Array.isArray(board.members) ? board.members : [];
    const memberId = inv.memberId || inv.email;
    if (memberId && !members.includes(memberId)) {
      members.push(memberId);
      await boardRef.update({ members, updatedAt: Date.now() });
    }

    emitInvite(req, { ...inv, inviteId }, 'accepted');
    return redirectOk(res, 'accepted', inv.boardId, inviteId);
  } catch (e) {
    return res.status(500).send(e.message);
  }
}

async function declineByLink(req, res) {
  try {
    const { inviteId } = req.params;
    const doc = await db.collection('invites').doc(inviteId).get();
    if (!doc.exists) return res.status(404).send('Invite not found');

    const inv = doc.data();

    if (inv.status !== 'declined') {
      await db.collection('invites').doc(inviteId)
        .set({ status: 'declined', respondedAt: Date.now() }, { merge: true });
      await db.collection('boards').doc(inv.boardId)
        .collection('invites').doc(inviteId)
        .set({ status: 'declined', respondedAt: Date.now() }, { merge: true });
    }

    emitInvite(req, { ...inv, inviteId }, 'declined');
    return redirectOk(res, 'declined', inv.boardId, inviteId);
  } catch (e) {
    return res.status(500).send(e.message);
  }
}

function emitInvite(req, inv, status) {
  try {
    const io = req.app.get('io');
    if (!io) return; // chưa gắn io vào app

    const payload = {
      type: 'invite.updated',
      boardId: inv.boardId,
      inviteId: inv.inviteId,
      status, // 'accepted' | 'declined' | 'pending'
      memberId: inv.memberId || inv.email,
      at: Date.now(),
    };

    io.to(`board:${inv.boardId}`).emit('invite.updated', payload);
    if (inv.email || inv.memberId) io.to(`user:${inv.email || inv.memberId}`).emit('invite.updated', payload);
    if (inv.boardOwnerId) io.to(`user:${inv.boardOwnerId}`).emit('invite.updated', payload);
  } catch { /* an toàn bỏ qua emit lỗi */ }
}

function redirectOk(res, status, boardId, inviteId) {
  const fe = process.env.FRONTEND_INVITE_RESULT_URL || 'http://localhost:5173/invite-result';
  const url = `${fe}?status=${encodeURIComponent(status)}&boardId=${encodeURIComponent(boardId)}&inviteId=${encodeURIComponent(inviteId)}`;
  return res.redirect(url);
}

module.exports = { acceptByLink, declineByLink };
