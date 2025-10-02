// Topbar component
import React from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import api from "@/api/client";
import Brand from "./Brand";

export default function Topbar() {
    const navigate = useNavigate();
    const doLogout = async () => {
        try { await api.post("/auth/logout"); } catch { }
        window.dispatchEvent(new CustomEvent("app:force-logout"));
        navigate("/auth");
    };

    return (
        <div className="h-14 border-b border-white/10 bg-zinc-900/70 backdrop-blur sticky top-0 z-30">
            <div className="max-w-7xl mx-auto px-4 h-full flex items-center justify-between">
                <Brand />
                <button onClick={doLogout} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200">
                    <LogOut className="w-4 h-4" /> Logout
                </button>
            </div>
        </div>
    );
}
