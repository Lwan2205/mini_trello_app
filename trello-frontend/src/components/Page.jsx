// Page layout component
import React from "react";

export default function Page({ children, className = "" }) {
    return (
        <div className={`min-h-[calc(100vh-3.5rem)] bg-gradient-to-br from-zinc-900 via-zinc-900 to-black text-zinc-100 ${className}`}>{children}</div>
    );
}
