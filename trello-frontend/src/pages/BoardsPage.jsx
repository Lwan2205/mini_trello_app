import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import api from "@/api/client";
import socket from "@/lib/socket";
import Page from "@/components/Page";

export default function BoardsPage() {
    useEffect(() => {
        function onBoardCreated(data) { setBoards((prev) => [...prev, data]); }
        function onBoardUpdated(data) { setBoards((prev) => prev.map((b) => b.id === data.id ? { ...b, ...data } : b)); }
        function onBoardDeleted(data) { setBoards((prev) => prev.filter((b) => b.id !== data.id)); }
        socket.on("board:created", onBoardCreated);
        socket.on("board:updated", onBoardUpdated);
        socket.on("board:deleted", onBoardDeleted);
        return () => {
            socket.off("board:created", onBoardCreated);
            socket.off("board:updated", onBoardUpdated);
            socket.off("board:deleted", onBoardDeleted);
        };
    }, []);

    const [boards, setBoards] = useState([]);
    const [creating, setCreating] = useState(false);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");

    const load = async () => {
        const res = await api.get("/boards");
        setBoards(res.data || []);
    };
    useEffect(() => { load(); }, []);

    const create = async (e) => {
        e.preventDefault();
        setCreating(true);
        try {
            const res = await api.post("/boards", { name, description });
            setBoards((b) => [...b, res.data]);
            setName(""); setDescription("");
        } finally { setCreating(false); }
    };

    return (
        <Page>
            <div className="max-w-7xl mx-auto px-4 py-8">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold">Your Workspaces</h2>
                    <Link to="/boards" className="hidden" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {boards.map((b) => (
                        <Link key={b.id} to={`/boards/${b.id}`} className="rounded-2xl border border-white/10 bg-zinc-950/70 hover:bg-zinc-900 p-4 transition shadow">
                            <div className="text-lg font-medium mb-1">{b.name}</div>
                            <div className="text-sm text-zinc-400 line-clamp-2">{b.description}</div>
                        </Link>
                    ))}
                    <div className="rounded-2xl border border-dashed border-white/15 bg-zinc-950/50 p-4">
                        <form onSubmit={create} className="space-y-2">
                            <div className="text-sm text-zinc-400">+ Create a new board</div>
                            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Board name" required className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10" />
                            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10" />
                            <button disabled={creating} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500">
                                <Plus className="w-4 h-4" /> Create
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </Page>
    );
}
