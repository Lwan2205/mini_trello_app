import React from "react";
import { BrowserRouter as Router } from "react-router-dom";
import AuthProvider from "@/context/AuthContext";
import Topbar from "@/components/Topbar";
import AppRoutes from "@/routes/AppRoutes";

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
