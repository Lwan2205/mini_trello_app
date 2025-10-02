// Brand component
import React from "react";
import { Link } from "react-router-dom";

export default function Brand() {
    return (
        <Link to={"/"} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center text-white font-black">S</div>
            <span className="text-xl font-semibold tracking-tight">Skylark</span>
        </Link>
    );
}
