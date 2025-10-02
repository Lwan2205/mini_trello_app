import React, { useEffect, useState } from "react";
import { ChevronLeft, X } from "lucide-react";
import { useParams } from "react-router-dom";
import api from "@/api/client";
import socket from "@/lib/socket";
import Page from "@/components/Page";
import GitHubAttach from "@/features/github/GitHubAttach";

export default function CardTasksPage() {
    const { boardId, cardId } = useParams();

    // Join board room để nhận realtime
    useEffect(() => {
        if (!boardId) return;
        function join() { socket.emit("joinBoard", boardId); }
        if (socket.connected) join();
        socket.on("connect", join);
        return () => {
            socket.emit("leaveBoard", boardId);
            socket.off("connect", join);
        };
    }, [boardId]);

    useEffect(() => {
        function onTaskCreated(data) { if (data.cardId === cardId) setTasks((prev) => [...prev, data]); }
        function onTaskUpdated(data) { if (data.cardId === cardId) setTasks((prev) => prev.map((t) => (t.id === data.id ? { ...t, ...data } : t))); }
        function onTaskDeleted(data) { if (data.cardId === cardId) setTasks((prev) => prev.filter((t) => t.id !== data.id)); }
        socket.on("task:created", onTaskCreated);
        socket.on("task:updated", onTaskUpdated);
        socket.on("task:deleted", onTaskDeleted);
        return () => {
            socket.off("task:created", onTaskCreated);
            socket.off("task:updated", onTaskUpdated);
            socket.off("task:deleted", onTaskDeleted);
        };
    }, [cardId]);

    const [card, setCard] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [title, setTitle] = useState("");

    const load = async () => {
        const [c, t] = await Promise.all([
            api.get(`/boards/${boardId}/cards/${cardId}`),
            api.get(`/boards/${boardId}/cards/${cardId}/tasks`),
        ]);
        setCard(c.data);
        setTasks(t.data || []);
    };
    useEffect(() => { load(); }, [boardId, cardId]);

    const createTask = async (e) => {
        e.preventDefault();
        if (!title) return;
        await api.post(`/boards/${boardId}/cards/${cardId}/tasks`, { title, description: "", status: "todo" });
        setTitle(""); // socket sẽ đẩy task mới về
    };

    const updateTask = async (taskId, patch) => {
        await api.put(`/boards/${boardId}/cards/${cardId}/tasks/${taskId}`, patch);
    };

    const removeTask = async (taskId) => {
        await api.delete(`/boards/${boardId}/cards/${cardId}/tasks/${taskId}`);
    };

    return (
        <Page>
            <div className="max-w-5xl mx-auto px-4 py-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <button onClick={() => history.back()} className="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-200"><ChevronLeft className="w-4 h-4" /> Back</button>
                        <h2 className="text-lg font-semibold">{card?.name}</h2>
                    </div>
                </div>

                <div className="grid md:grid-cols-[2fr_1fr] gap-6">
                    <div>
                        <div className="rounded-2xl bg-zinc-950/70 border border-white/10 p-4">
                            <div className="text-sm text-zinc-400 mb-2">Tasks</div>
                            <div className="space-y-2">
                                {tasks.map((t) => (
                                    <div key={t.id} className="rounded-xl bg-zinc-900 border border-white/10 p-3">
                                        <div className="flex items-center justify-between">
                                            <input defaultValue={t.title} onBlur={(e) => updateTask(t.id, { title: e.target.value })} className="bg-transparent outline-none font-medium" />
                                            <div className="flex items-center gap-2">
                                                <select defaultValue={t.status} onChange={(e) => updateTask(t.id, { status: e.target.value })} className="bg-zinc-800 rounded-lg px-2 py-1 text-xs">
                                                    <option>todo</option><option>doing</option><option>done</option>
                                                </select>
                                                <button onClick={() => removeTask(t.id)} className="text-zinc-400 hover:text-zinc-200"><X className="w-4 h-4" /></button>
                                            </div>
                                        </div>
                                        <textarea placeholder="Description" defaultValue={t.description} onBlur={(e) => updateTask(t.id, { description: e.target.value })}
                                            className="w-full mt-2 bg-transparent outline-none text-sm text-zinc-300" />
                                    </div>
                                ))}
                                {tasks.length === 0 && <div className="text-sm text-zinc-500">No tasks yet.</div>}
                            </div>
                            <form onSubmit={createTask} className="mt-3 flex items-center gap-2">
                                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task" className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-white/10" />
                                <button className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500">Add</button>
                            </form>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="rounded-2xl bg-zinc-950/70 border border-white/10 p-4">
                            <GitHubAttach boardId={boardId} cardId={cardId} />
                        </div>
                    </div>
                </div>
            </div>
        </Page>
    );
}
