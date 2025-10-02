// App routes
import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import AuthPage from "@/pages/AuthPage";
import BoardsPage from "@/pages/BoardsPage";
import BoardPage from "@/pages/BoardPage";
import CardTasksPage from "@/pages/CardTasksPage";
import Page from "@/components/Page";

function Protected({ children }) {
    const { status } = useAuth();
    if (status === "checking") {
        return <Page className="grid place-items-center"><div className="text-zinc-400">Checking session…</div></Page>;
    }
    if (status === "guest") return <Navigate to="/auth" replace />;
    return children;
}

export default function AppRoutes() {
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
