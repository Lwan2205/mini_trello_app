import React, { useState } from "react";
import { motion } from "framer-motion";
import { X, Users } from "lucide-react";
import api from "@/api/client";

export default function InviteDialog({ open, onClose, boardId }) {
    const [email, setEmail] = useState("");
    const [sending, setSending] = useState(false);
    if (!open) return null;

    const send = async (e) => {
        e.preventDefault();
        setSending(true);
        try {
            await api.post(`/boards/${boardId}/invite`, {
                invite_id: cryptoRandom(),
                board_owner_id: "owner",
                member_id: email,
                email_member: email,
                status: "pending",
            });
            onClose?.();
        } finally { setSending(false); }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm grid place-items-center z-50">
            <motion.div initial={{ scale: .96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                className="w-[32rem] max-w-[95vw] rounded-2xl bg-zinc-950 border border-white/10 p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="text-lg font-semibold">Invite to Board</div>
                    <button onClick={onClose} className="text-zinc-400 hover:text-zinc-200"><X className="w-5 h-5" /></button>
                </div>
                <form onSubmit={send} className="space-y-3">
                    <input value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Email address or name" className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10" />
                    <div className="flex items-center justify-end gap-2">
                        <button type="button" onClick={onClose} className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700">Cancel</button>
                        <button disabled={sending} className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500">Send invite</button>
                    </div>
                </form>
            </motion.div>
        </div>
    );
}

function cryptoRandom() {
    return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
}
