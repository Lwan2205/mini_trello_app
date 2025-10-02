import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "@/api/client";
import socket from "@/lib/socket";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export default function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [status, setStatus] = useState("checking"); // checking | authed | guest

    useEffect(() => {
        let ignore = false;
        (async () => {
            setStatus("checking");
            try {
                const res = await api.get("/auth/me");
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
        if (status === "authed") {
            if (!socket.connected) socket.connect();
        } else {
            if (socket.connected) socket.disconnect();
        }
    }, [status]);

    const value = useMemo(() => ({ user, setUser, status, setStatus }), [user, status]);
    return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
