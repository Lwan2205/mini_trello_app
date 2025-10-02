const { db } = require('../config/db');

// GET /boards/:boardId/cards/:cardId/tasks
async function listTasks(req, res) {
    try {
        const { boardId, cardId } = req.params;
        const snap = await db.collection('boards').doc(boardId)
            .collection('cards').doc(cardId).collection('tasks').get();

        const list = [];
        snap.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
        return res.json(list.map(t => ({
            id: t.id,
            cardId,
            title: t.title,
            description: t.description,
            status: t.status
        })));
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// POST /boards/:boardId/cards/:cardId/tasks
async function createTask(req, res) {
    try {
        const { boardId, cardId } = req.params;
        const { title, description, status } = req.body || {};
        const ownerId = req.user.email;
        const now = Date.now();
        const taskObj = {
            title,
            description,
            status,
            ownerId,
            assignees: [],
            createdAt: now,
            updatedAt: now,
        };
        const ref = await db.collection('boards').doc(boardId)
            .collection('cards').doc(cardId)
            .collection('tasks').add(taskObj);

        // Lấy lại task vừa tạo để đảm bảo đủ trường
        const doc = await ref.get();
        const t = doc.data();
        const data = {
            id: ref.id,
            cardId,
            title: t.title,
            description: t.description,
            status: t.status,
            ownerId: t.ownerId,
            assignees: t.assignees,
            createdAt: t.createdAt,
            updatedAt: t.updatedAt
        };
        // Emit socket
        const io = req.app.get("io");
        io.to(`board:${boardId}`).emit("task:created", data);
        return res.status(201).json(data);
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// GET /boards/:boardId/cards/:cardId/tasks/:taskId
async function getTask(req, res) {
    try {
        const { boardId, cardId, taskId } = req.params;
        const doc = await db.collection('boards').doc(boardId)
            .collection('cards').doc(cardId)
            .collection('tasks').doc(taskId).get();

        if (!doc.exists) return res.status(404).json({ error: 'Task not found' });
        const t = doc.data();
        return res.json({
            id: taskId,
            cardId,
            title: t.title,
            description: t.description,
            status: t.status
        });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// PUT /boards/:boardId/cards/:cardId/tasks/:taskId
// (ví dụ cập nhật id/card_owner_id/card_id tuỳ business – ở đây demo update status/description)
async function updateTask(req, res) {
    try {
        const { boardId, cardId, taskId } = req.params;
        const { title, description, status } = req.body || {};
        const ref = db.collection('boards').doc(boardId)
            .collection('cards').doc(cardId)
            .collection('tasks').doc(taskId);

        // Chỉ merge các trường có giá trị (bỏ qua undefined)
        const updateData = { updatedAt: Date.now() };
        if (typeof title !== 'undefined') updateData.title = title;
        if (typeof description !== 'undefined') updateData.description = description;
        if (typeof status !== 'undefined') updateData.status = status;

        await ref.set(updateData, { merge: true });
        const t = (await ref.get()).data();
        // Emit socket
        const io = req.app.get("io");
        io.to(`board:${boardId}`).emit("task:updated", { id: taskId, cardId, title: t.title, description: t.description, status: t.status });
        return res.json({ id: taskId, cardId, title: t.title, description: t.description, status: t.status });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// DELETE /boards/:boardId/cards/:cardId/tasks/:taskId
async function deleteTask(req, res) {
    try {
        const { boardId, cardId, taskId } = req.params;
        await db.collection('boards').doc(boardId)
            .collection('cards').doc(cardId)
            .collection('tasks').doc(taskId).delete();
        // Emit socket
        const io = req.app.get("io");
        io.to(`board:${boardId}`).emit("task:deleted", { id: taskId, cardId });
        return res.status(204).send();
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// POST /boards/:boardId/cards/:cardId/tasks/:taskId/assign
async function assignMember(req, res) {
    try {
        const { boardId, cardId, taskId } = req.params;
        const { memberId } = req.body || {};
        if (!memberId) return res.status(400).json({ error: 'memberId required' });

        const ref = db.collection('boards').doc(boardId)
            .collection('cards').doc(cardId)
            .collection('tasks').doc(taskId);

        const t = (await ref.get()).data() || {};
        const assignees = Array.isArray(t.assignees) ? t.assignees : [];
        if (!assignees.includes(memberId)) assignees.push(memberId);

        await ref.update({ assignees, updatedAt: Date.now() });
        return res.status(201).json({ taskId, memberId });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// GET /boards/:boardId/cards/:cardId/tasks/:taskId/assign
async function getAssignedMembers(req, res) {
    try {
        const { boardId, cardId, taskId } = req.params;
        const doc = await db.collection('boards').doc(boardId)
            .collection('cards').doc(cardId)
            .collection('tasks').doc(taskId).get();

        if (!doc.exists) return res.json([]);
        const t = doc.data();
        const list = (t.assignees || []).map(m => ({ taskId, memberId: m }));
        return res.json(list);
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// DELETE /boards/:boardId/cards/:cardId/tasks/:taskId/assign/:memberId
async function removeAssignedMember(req, res) {
    try {
        const { boardId, cardId, taskId, memberId } = req.params;
        const ref = db.collection('boards').doc(boardId)
            .collection('cards').doc(cardId)
            .collection('tasks').doc(taskId);

        const t = (await ref.get()).data() || {};
        const assignees = (t.assignees || []).filter(m => m !== memberId);
        await ref.update({ assignees, updatedAt: Date.now() });

        return res.status(204).send();
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

/** ---------- GitHub Attachments on Task ---------- **/

// POST /boards/:boardId/cards/:cardId/tasks/:taskId/github-attach
// body: { type: 'pull_request'|'commit'|'issue', number?:string, sha?:string }
async function attachGithub(req, res) {
    try {
        const { boardId, cardId, taskId } = req.params;
        const { type, number, sha } = req.body || {};
        if (!type || !['pull_request', 'commit', 'issue'].includes(type)) {
            return res.status(400).json({ error: 'Invalid type' });
        }

        const attachmentsRef = db.collection('boards').doc(boardId)
            .collection('cards').doc(cardId)
            .collection('tasks').doc(taskId)
            .collection('attachments');

        const payload = { type, number: number || null, sha: sha || null, createdAt: Date.now() };
        const ref = await attachmentsRef.add(payload);

        return res.status(201).json({
            taskId,
            attachmentId: ref.id,
            ...payload
        });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// GET /boards/:boardId/cards/:cardId/tasks/:taskId/github-attachments
async function listGithubAttachments(req, res) {
    try {
        const { boardId, cardId, taskId } = req.params;
        const snap = await db.collection('boards').doc(boardId)
            .collection('cards').doc(cardId)
            .collection('tasks').doc(taskId)
            .collection('attachments').get();

        const list = [];
        snap.forEach(doc => list.push({ attachmentId: doc.id, ...doc.data() }));
        return res.json(list);
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

// DELETE /boards/:boardId/cards/:cardId/tasks/:taskId/github-attachments/:attachmentId
async function deleteGithubAttachment(req, res) {
    try {
        const { boardId, cardId, taskId, attachmentId } = req.params;
        await db.collection('boards').doc(boardId)
            .collection('cards').doc(cardId)
            .collection('tasks').doc(taskId)
            .collection('attachments').doc(attachmentId).delete();
        return res.status(204).send();
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
}

module.exports = {
    listTasks,
    createTask,
    getTask,
    updateTask,
    deleteTask,
    assignMember,
    getAssignedMembers,
    removeAssignedMember,
    attachGithub,
    listGithubAttachments,
    deleteGithubAttachment,
};
