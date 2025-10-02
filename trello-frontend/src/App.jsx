import React, { useEffect, useMemo, useRef, useState, createContext, useContext } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  Github, LogOut, Plus, Users, Mail, ShieldCheck,
  ChevronLeft, ChevronRight, Link2, X, Loader2
} from "lucide-react";
import socket from "./lib/socket";

/**
 * =============================
 * API CLIENT (Axios + Refresh)
 * =============================
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000",
  withCredentials: true,
});

let isRefreshing = false;
let queue = [];
const enqueue = (cb) => queue.push(cb);
const flush = (err) => { const q = [...queue]; queue = []; q.forEach((cb) => cb(err)); };

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const { response, config } = error || {};
    const code = response?.data?.code;
    const isRefreshCall = config?.url?.includes("/auth/refresh-token");

    if (response?.status === 401 && code === "AT_EXPIRED" && !isRefreshCall) {
      if (isRefreshing) {
        await new Promise((resolve, reject) => enqueue((err) => (err ? reject(err) : resolve())));
        return api(config);
      }
      isRefreshing = true;
      try {
        await api.post("/auth/refresh-token");
        flush(null);
        return api(config);
      } catch (e) {
        flush(e);
        window.dispatchEvent(new CustomEvent("app:force-logout"));
        throw e;
      } finally {
        isRefreshing = false;
      }
    }
    if (isRefreshCall && response?.status === 401) {
      window.dispatchEvent(new CustomEvent("app:force-logout"));
    }
    throw error;
  }
);

/**
 * =============================
 * AUTH CONTEXT
 * =============================
 */
const AuthCtx = createContext(null);
const useAuth = () => useContext(AuthCtx);

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("checking"); // <— QUAN TRỌNG

  // Khôi phục phiên khi app mount
  useEffect(() => {
    let ignore = false;
    (async () => {
      setStatus("checking");
      try {
        const res = await api.get("/auth/me"); // nhẹ, rõ ràng
        if (!ignore) {
          setUser(res.data); // { email, name, ... }
          setStatus("authed");
        }
      } catch {
        if (!ignore) setStatus("guest");
      }
    })();

    const onForceLogout = () => {
      setUser(null);
      setStatus("guest");
    };
    window.addEventListener("app:force-logout", onForceLogout);
    return () => {
      ignore = true;
      window.removeEventListener("app:force-logout", onForceLogout);
    };
  }, []);

  useEffect(() => {
    if (status === "authed") { if (!socket.connected) socket.connect(); }
    else { if (socket.connected) socket.disconnect(); }
  }, [status]);

  const value = useMemo(() => ({ user, setUser, status, setStatus }), [user, status]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

/**
 * =============================
 * SHELL / LAYOUT
 * =============================
 */
function Brand() {
  return (
    <Link to={"/"} className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center text-white font-black">S</div>
      <span className="text-xl font-semibold tracking-tight">Skylark</span>
    </Link>
  );
}

function Topbar() {
  const { status } = useAuth();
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
        <div className="flex items-center gap-2">
          {status === "authed" ? (
            <button onClick={doLogout} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Page({ children, className = "" }) {
  return (
    <div className={`min-h-[calc(100vh-3.5rem)] bg-gradient-to-br from-zinc-900 via-zinc-900 to-black text-zinc-100 ${className}`}>{children}</div>
  );
}

/**
 * =============================
 * AUTH PAGES
 * =============================
 */
function AuthPage() {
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
      navigate("/boards"); // đăng nhập xong vào boards
    } catch (err) {
      setMsg(err?.response?.data?.error || "Invalid code");
    } finally { setLoading(false); }
  };

  return (
    <Page className="grid place-items-center p-6">
      <div className="max-w-6xl w-full grid lg:grid-cols-[1fr_28rem_1fr] items-center gap-10">
        <img src="/illustration-left.svg" alt="left" className="hidden lg:block w-full opacity-90" />
        <motion.div initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="rounded-2xl bg-zinc-950/70 border border-white/10 shadow-xl p-8">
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
        <img src="/illustration-right.svg" alt="right" className="hidden lg:block w-full opacity-90" />
      </div>
    </Page>
  );
}

/**
 * =============================
 * BOARDS
 * =============================
 */
const DEFAULT_COLUMNS = [
  { id: "todo", title: "To do" },
  { id: "doing", title: "Doing" },
  { id: "done", title: "Done" },
];

function BoardsPage() {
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
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/boards");
      setBoards(res.data || []);
    } finally { setLoading(false); }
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

/**
 * =============================
 * BOARD PAGE
 * =============================
 */
function BoardPage() {
  const { boardId } = useParams();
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
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [b, c] = await Promise.all([
        api.get(`/boards/${boardId}`),
        api.get(`/boards/${boardId}/cards`),
      ]);
      setBoard(b.data);
      const enriched = (c.data || []).map((x) => ({ ...x, params: x.params || { status: "todo" } }));
      setCards(enriched);
    } finally { setLoading(false); }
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

  const { user } = useAuth();
  const members = board?.members?.filter((m) => m !== user?.email) || [];
  return (
    <Page>
      <div className="flex min-h-[calc(100vh-3.5rem)]">
        {/* Sidebar member */}
        <aside className="w-56 bg-zinc-950/80 border-r border-white/10 p-4 flex flex-col gap-2">
          <div className="font-semibold text-zinc-300 mb-2">Members</div>
          {members.length === 0 && <div className="text-xs text-zinc-500">No other members</div>}
          {members.map((m) => (
            <div key={m} className="px-3 py-2 rounded-lg bg-zinc-800 text-xs text-zinc-100 truncate" title={m}>{m}</div>
          ))}
          <button onClick={() => setShowInvite(true)} className="mt-4 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs"><Users className="w-4 h-4" /> Invite member</button>
        </aside>
        {/* Main content */}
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

function Column({ column, cards, onCreate, onDrop }) {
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

function CardItem({ card }) {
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

/**
 * =============================
 * TASKS + GitHub Attach
 * =============================
 */
function CardTasksPage() {
  const { boardId, cardId } = useParams();
  // Join board room khi vào trang task
  useEffect(() => {
    if (!boardId) return;
    function join() {
      socket.emit("joinBoard", boardId);
    }
    // Join ngay nếu đã connect
    if (socket.connected) join();
    // Luôn join lại mỗi khi socket connect lại
    socket.on("connect", join);
    return () => {
      socket.emit("leaveBoard", boardId);
      socket.off("connect", join);
    };
  }, [boardId]);
  useEffect(() => {
    function onTaskCreated(data) {
      console.log("[socket] task:created", data);
      if (data.cardId === cardId) setTasks((prev) => [...prev, data]);
    }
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
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const [c, t] = await Promise.all([
        api.get(`/boards/${boardId}/cards/${cardId}`),
        api.get(`/boards/${boardId}/cards/${cardId}/tasks`),
      ]);
      setCard(c.data);
      setTasks(t.data || []);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [boardId, cardId]);

  const createTask = async (e) => {
    e.preventDefault();
    if (!title) return;
    await api.post(`/boards/${boardId}/cards/${cardId}/tasks`, { title, description: "", status: "todo" });
    setTitle("");
    // Không gọi lại load(), socket sẽ tự cập nhật state qua realtime
  };

  const updateTask = async (taskId, patch) => {
    await api.put(`/boards/${boardId}/cards/${cardId}/tasks/${taskId}`, patch);
    // Không gọi lại setTasks, socket sẽ tự cập nhật state qua realtime
  };

  const removeTask = async (taskId) => {
    await api.delete(`/boards/${boardId}/cards/${cardId}/tasks/${taskId}`);
    // Không gọi lại setTasks, socket sẽ tự cập nhật state qua realtime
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
                <button className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500"><Plus className="w-4 h-4" /> Add</button>
              </form>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl bg-zinc-950/70 border border-white/10 p-4">
              <div className="text-sm text-zinc-400 mb-2">Power-Ups</div>
              <div className="flex items-center gap-2 mb-3">
                <Github className="w-4 h-4" /> <div className="font-medium">GitHub</div>
              </div>
              <GitHubAttach boardId={boardId} cardId={cardId} />
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}

function GitHubAttach({ boardId, cardId }) {
  const [taskId, setTaskId] = useState("");
  const [type, setType] = useState("pull_request");
  const [number, setNumber] = useState("");
  const [sha, setSha] = useState("");
  const [attachments, setAttachments] = useState([]);

  const load = async () => {
    if (!taskId) return setAttachments([]);
    const res = await api.get(`/boards/${boardId}/cards/${cardId}/tasks/${taskId}/github-attachments`);
    setAttachments(res.data || []);
  };
  useEffect(() => { load(); }, [taskId]);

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

  const [tasks, setTasks] = useState([]);
  useEffect(() => {
    (async () => {
      const res = await api.get(`/boards/${boardId}/cards/${cardId}/tasks`);
      setTasks(res.data || []);
    })();
  }, [boardId, cardId]);

  return (
    <div>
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
        <button onClick={attach} className="mt-2 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700"><Link2 className="w-4 h-4" /> Attach</button>
      </div>

      <div className="mt-4">
        <div className="text-sm text-zinc-400 mb-2">Attachments</div>
        <div className="space-y-2">
          {attachments.map((a) => (
            <div key={a.attachmentId} className="rounded-xl bg-zinc-900 border border-white/10 p-3 flex items-center justify-between">
              <div className="text-sm">
                {a.url ? (<a href={a.url} target="_blank" rel="noreferrer">
                  {a.type === 'commit' ? `Commit ${a.sha?.slice(0, 7)} — ${a.title || ''}` :
                    a.type === 'pull_request' ? `PR #${a.number} — ${a.title || ''}` :
                      `Issue #${a.number} — ${a.title || ''}`}
                </a>) : (a.type === 'commit' ? `commit:${a.sha}` : `${a.type}:${a.number}`)}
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

function InviteDialog({ open, onClose, boardId }) {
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
      <motion.div initial={{ scale: .96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-[32rem] max-w-[95vw] rounded-2xl bg-zinc-950 border border-white/10 p-6">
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

/**
 * =============================
 * ROUTING
 * =============================
 */
function Protected({ children }) {
  const { status } = useAuth();
  if (status === "checking") {
    return <Page className="grid place-items-center"><div className="text-zinc-400">Checking session…</div></Page>;
  }
  if (status === "guest") return <Navigate to="/auth" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/boards" replace />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/boards" element={<Protected><BoardsPage /></Protected>} />
      <Route path="/boards/:boardId" element={<Protected><BoardPage /></Protected>} />
      <Route path="/boards/:boardId/tasks/:cardId" element={<Protected><CardTasksPage /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen bg-black text-zinc-100">
          <Topbar />
          <AppRoutes />
        </div>
      </AuthProvider>
    </Router>
  );
}
