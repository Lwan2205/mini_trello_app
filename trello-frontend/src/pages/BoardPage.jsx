import React, { useEffect, useState } from "react";
import { ChevronLeft, Users } from "lucide-react";
import { useParams } from "react-router-dom";
import api from "@/api/client";
import socket from "@/lib/socket";
import Page from "@/components/Page";
import Column from "@/components/Column";
import InviteDialog from "@/components/InviteDialog";
import { useAuth } from "@/context/AuthContext";

const DEFAULT_COLUMNS = [
    { id: "todo", title: "To do" },
    { id: "doing", title: "Doing" },
    { id: "done", title: "Done" },
];

export default function BoardPage() {
    const { boardId } = useParams();
    const { user } = useAuth();

    useEffect(() => {
        if (boardId && socket.connected) {
            socket.emit("joinBoard", boardId);
            return () => socket.emit("leaveBoard", boardId);
        }
    }, [boardId, socket.connected]);

    useEffect(() => {
        function onCardCreated(data) { setCards((prev) => [...prev, { ...data, params: { status: "todo" } }]); }
        function onCardUpdated(data) { setCards((prev) => prev.map((c) => c.id === data.id ? { ...c, ...data } : c)); }
        function onCardDeleted(data) { setCards((prev) => prev.filter((c) => c.id !== data.id)); }
        function onBoardUpdated(data) { setBoard((prev) => prev && prev.id === data.id ? { ...prev, ...data } : prev); }
        socket.on("card:created", onCardCreated);
        socket.on("card:updated", onCardUpdated);
        socket.on("card:deleted", onCardDeleted);
        socket.on("board:updated", onBoardUpdated);
        return () => {
            socket.off("card:created", onCardCreated);
            socket.off("card:updated", onCardUpdated);
            socket.off("card:deleted", onCardDeleted);
            socket.off("board:updated", onBoardUpdated);
        };
    }, [boardId]);

    const [board, setBoard] = useState(null);
    const [cards, setCards] = useState([]);
    const [showInvite, setShowInvite] = useState(false);

    const load = async () => {
        const [b, c] = await Promise.all([
            api.get(`/boards/${boardId}`),
            api.get(`/boards/${boardId}/cards`),
        ]);
        setBoard(b.data);
        const enriched = (c.data || []).map((x) => ({ ...x, params: x.params || { status: "todo" } }));
        setCards(enriched);
    };
    useEffect(() => { load(); }, [boardId]);
    useEffect(() => { const t = setInterval(load, 8000); return () => clearInterval(t); }, [boardId]);

    const createCard = async (status) => {
        const name = prompt("Card title");
        if (!name) return;
        const res = await api.post(`/boards/${boardId}/cards`, { name, description: "", createdAt: Date.now(), params: { status } });
        setCards((prev) => [...prev, { ...res.data, params: { status } }]);
    };

    const updateCardStatus = async (card, status) => {
        setCards((list) => list.map((c) => (c.id === card.id ? { ...c, params: { ...(c.params || {}), status } } : c)));
        try {
            await api.put(`/boards/${boardId}/cards/${card.id}`, { params: { ...(card.params || {}), status } });
        } catch { }
    };

    const members = board?.members?.filter((m) => m !== user?.email) || [];

    return (
        <Page>
            <div className="flex min-h-[calc(100vh-3.5rem)]">
                <aside className="w-56 bg-zinc-950/80 border-r border-white/10 p-4 flex flex-col gap-2">
                    <div className="font-semibold text-zinc-300 mb-2">Members</div>
                    {members.length === 0 && <div className="text-xs text-zinc-500">No other members</div>}
                    {members.map((m) => (
                        <div key={m} className="px-3 py-2 rounded-lg bg-zinc-800 text-xs text-zinc-100 truncate" title={m}>{m}</div>
                    ))}
                    <button onClick={() => setShowInvite(true)} className="mt-4 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs">
                        <Users className="w-4 h-4" /> Invite member
                    </button>
                </aside>

                <div className="flex-1 px-4 py-6">
                    <div className="flex items-center gap-3 mb-4">
                        <button onClick={() => history.back()} className="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-200"><ChevronLeft className="w-4 h-4" /> Back</button>
                        <h2 className="text-xl font-semibold">{board?.name || "Board"}</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {DEFAULT_COLUMNS.map((col) => (
                            <Column
                                key={col.id}
                                column={col}
                                cards={cards.filter((c) => (c.params?.status || "todo") === col.id)}
                                onCreate={() => createCard(col.id)}
                                onDrop={(card) => updateCardStatus(card, col.id)}
                            />
                        ))}
                    </div>
                </div>
            </div>

            <InviteDialog open={showInvite} onClose={() => setShowInvite(false)} boardId={boardId} />
        </Page>
    );
}
