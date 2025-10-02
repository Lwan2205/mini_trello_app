import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";

export default function CardItem({ card }) {
    const navigate = useNavigate();
    const onDragStart = (e) => {
        e.dataTransfer.setData("text/json", JSON.stringify(card));
        e.dataTransfer.effectAllowed = "move";
    };
    return (
        <motion.div layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            draggable onDragStart={onDragStart}
            className="rounded-xl bg-zinc-900 border border-white/10 p-3 cursor-grab active:cursor-grabbing">
            <div className="font-medium text-sm">{card.name}</div>
            <div className="text-xs text-zinc-400 line-clamp-1">{card.description || "No description"}</div>
            <div className="mt-2 flex items-center justify-end">
                <button onClick={() => navigate(`tasks/${card.id}`)} className="text-xs inline-flex items-center gap-1 text-zinc-300 hover:text-white">
                    Details <ChevronRight className="w-3 h-3" />
                </button>
            </div>
        </motion.div>
    );
}
