import React, { useEffect, useState } from "react";
import { Github, Link2, X } from "lucide-react";
import api from "@/api/client";

export default function GitHubAttach({ boardId, cardId }) {
    const [taskId, setTaskId] = useState("");
    const [type, setType] = useState("pull_request");
    const [number, setNumber] = useState("");
    const [sha, setSha] = useState("");
    const [attachments, setAttachments] = useState([]);
    const [tasks, setTasks] = useState([]);

    useEffect(() => {
        (async () => {
            const res = await api.get(`/boards/${boardId}/cards/${cardId}/tasks`);
            setTasks(res.data || []);
        })();
    }, [boardId, cardId]);

    const loadAttachments = async () => {
        if (!taskId) return setAttachments([]);
        const res = await api.get(`/boards/${boardId}/cards/${cardId}/tasks/${taskId}/github-attachments`);
        setAttachments(res.data || []);
    };
    useEffect(() => { loadAttachments(); }, [taskId]);

    const attach = async (e) => {
        e.preventDefault();
        if (!taskId) return alert("Choose a task first");
        const payload = { type };
        if (type === "commit") payload.sha = sha; else payload.number = number;
        const res = await api.post(`/boards/${boardId}/cards/${cardId}/tasks/${taskId}/github-attach`, payload);
        setAttachments((prev) => [...prev, res.data]);
        setNumber(""); setSha("");
    };

    const remove = async (attId) => {
        await api.delete(`/boards/${boardId}/cards/${cardId}/tasks/${taskId}/github-attachments/${attId}`);
        setAttachments((prev) => prev.filter((a) => a.attachmentId !== attId));
    };

    return (
        <div>
            <div className="flex items-center gap-2 mb-3">
                <Github className="w-4 h-4" /> <div className="font-medium">GitHub</div>
            </div>

            <div className="space-y-2">
                <label className="block text-sm">Select task</label>
                <select value={taskId} onChange={(e) => setTaskId(e.target.value)} className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2">
                    <option value="">— choose —</option>
                    {tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                </select>

                <div className="grid grid-cols-2 gap-2 mt-2">
                    <select value={type} onChange={(e) => setType(e.target.value)} className="bg-zinc-900 border border-white/10 rounded-xl px-3 py-2">
                        <option value="pull_request">Pull Request</option>
                        <option value="issue">Issue</option>
                        <option value="commit">Commit</option>
                    </select>
                    {type === "commit" ? (
                        <input value={sha} onChange={(e) => setSha(e.target.value)} placeholder="commit sha" className="bg-zinc-900 border border-white/10 rounded-xl px-3 py-2" />
                    ) : (
                        <input value={number} onChange={(e) => setNumber(e.target.value)} placeholder={`${type} number`} className="bg-zinc-900 border border-white/10 rounded-xl px-3 py-2" />
                    )}
                </div>

                <button onClick={attach} className="mt-2 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700">
                    <Link2 className="w-4 h-4" /> Attach
                </button>
            </div>

            <div className="mt-4">
                <div className="text-sm text-zinc-400 mb-2">Attachments</div>
                <div className="space-y-2">
                    {attachments.map((a) => (
                        <div key={a.attachmentId} className="rounded-xl bg-zinc-900 border border-white/10 p-3 flex items-center justify-between">
                            <div className="text-sm">
                                {a.url ? (
                                    <a href={a.url} target="_blank" rel="noreferrer">
                                        {a.type === 'commit' ? `Commit ${a.sha?.slice(0, 7)} — ${a.title || ''}` :
                                            a.type === 'pull_request' ? `PR #${a.number} — ${a.title || ''}` :
                                                `Issue #${a.number} — ${a.title || ''}`}
                                    </a>
                                ) : (a.type === 'commit' ? `commit:${a.sha}` : `${a.type}:${a.number}`)}
                            </div>
                            <button onClick={() => remove(a.attachmentId)} className="text-zinc-400 hover:text-zinc-200"><X className="w-4 h-4" /></button>
                        </div>
                    ))}
                    {attachments.length === 0 && <div className="text-sm text-zinc-500">No attachments.</div>}
                </div>
            </div>
        </div>
    );
}
