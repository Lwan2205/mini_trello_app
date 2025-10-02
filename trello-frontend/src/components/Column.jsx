import React, { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import CardItem from "./CardItem";

export default function Column({ column, cards, onCreate, onDrop }) {
    const ref = useRef(null);
    const onDragOver = (e) => { e.preventDefault(); ref.current?.classList.add("ring-2", "ring-purple-500"); };
    const onDragLeave = () => ref.current?.classList.remove("ring-2", "ring-purple-500");
    const onDropHandler = (e) => {
        e.preventDefault();
        ref.current?.classList.remove("ring-2", "ring-purple-500");
        const payload = e.dataTransfer.getData("text/json");
        if (!payload) return;
        try { const card = JSON.parse(payload); onDrop?.(card); } catch { }
    };

    return (
        <div ref={ref} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDropHandler}
            className="rounded-2xl bg-zinc-950/70 border border-white/10 p-3 min-h-[60vh]">
            <div className="flex items-center justify-between mb-2">
                <div className="font-semibold">{column.title}</div>
                <button onClick={onCreate} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs"><Plus className="w-3 h-3" /> Add a card</button>
            </div>
            <div className="space-y-2">
                <AnimatePresence>
                    {cards.map((c) => (<CardItem key={c.id} card={c} />))}
                </AnimatePresence>
            </div>
        </div>
    );
}
