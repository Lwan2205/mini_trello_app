import React, { useState } from "react";
import { motion } from "framer-motion";
import { Github, Loader2, Mail, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "@/api/client";
import Page from "@/components/Page";
import { useAuth } from "@/context/AuthContext";

export default function AuthPage() {
    const { setStatus } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [phase, setPhase] = useState("email"); // email | code
    const [code, setCode] = useState("");
    const [loading, setLoading] = useState(false);
    const [msg, setMsg] = useState("");

    const submitEmail = async (e) => {
        e.preventDefault();
        setLoading(true); setMsg("");
        try {
            await api.post("/auth/request-code", { email });
            setPhase("code");
            setMsg("We have sent a 6-digit code to your email.");
        } catch (err) {
            setMsg(err?.response?.data?.error || "Cannot send code");
        } finally { setLoading(false); }
    };

    const submitCode = async (e) => {
        e.preventDefault();
        setLoading(true); setMsg("");
        try {
            await api.post("/auth/verify-code", { email, code });
            setStatus("authed");
            navigate("/boards");
        } catch (err) {
            setMsg(err?.response?.data?.error || "Invalid code");
        } finally { setLoading(false); }
    };

    return (
        <Page className="grid place-items-center p-6">
            <div className="max-w-6xl w-full flex justify-center">
                <motion.div
                    initial={{ y: 8, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="rounded-2xl bg-zinc-950/70 border border-white/10 shadow-xl p-8 w-full max-w-md"
                >
                    <div className="flex flex-col items-center mb-6">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-purple-500 grid place-items-center text-white font-black mb-2">S</div>
                        <h1 className="text-2xl font-bold">{phase === "email" ? "Log in to continue" : "Email Verification"}</h1>
                        <p className="text-sm text-zinc-400 mt-1">This site is protected by reCAPTCHA and the Google Privacy Policy and Terms of Service apply.</p>
                    </div>

                    {phase === "email" ? (
                        <form onSubmit={submitEmail} className="space-y-3">
                            <label className="block text-sm">Enter your email</label>
                            <input value={email} onChange={(e) => setEmail(e.target.value)} required type="email" className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-white/10 focus:outline-none focus:ring-2 focus:ring-purple-500" />
                            <button disabled={loading} className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60">
                                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />} Continue
                            </button>
                            <div className="text-xs text-zinc-500">Or use GitHub</div>
                            <a href={(import.meta.env.VITE_API_URL || "http://localhost:4000") + "/auth/github"} className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700">
                                <Github className="w-4 h-4" /> Continue with GitHub
                            </a>
                            {msg && <p className="text-sm text-amber-400">{msg}</p>}
                        </form>
                    ) : (
                        <form onSubmit={submitCode} className="space-y-3">
                            <label className="block text-sm">Enter code verification</label>
                            <input value={code} onChange={(e) => setCode(e.target.value)} required placeholder="6-digit code" className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-white/10 focus:outline-none focus:ring-2 focus:ring-purple-500" />
                            <button disabled={loading} className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60">
                                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />} Submit
                            </button>
                            {msg && <p className="text-sm text-amber-400">{msg}</p>}
                        </form>
                    )}
                </motion.div>
            </div>
        </Page>
    );
}
