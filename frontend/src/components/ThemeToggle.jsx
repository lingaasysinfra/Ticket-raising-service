import { useState, useEffect } from "react";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem("theme") === "dark";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      root.classList.remove("light");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      root.classList.add("light");
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

  return (
    <button
      onClick={() => setIsDark((v) => !v)}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      className={`relative w-14 h-7 rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-orange-400 flex-shrink-0
        ${isDark ? "bg-slate-700" : "bg-orange-100 border border-orange-200"}`}
    >
      {/* Sun icon (left side) */}
      <span className="absolute left-1.5 top-1/2 -translate-y-1/2 transition-opacity duration-200"
            style={{ opacity: isDark ? 0 : 1 }}>
        <Sun size={13} className="text-yellow-500" />
      </span>

      {/* Moon icon (right side) */}
      <span className="absolute right-1.5 top-1/2 -translate-y-1/2 transition-opacity duration-200"
            style={{ opacity: isDark ? 1 : 0 }}>
        <Moon size={13} className="text-slate-400" />
      </span>

      {/* Sliding knob */}
      <span
        className={`absolute top-0.5 w-6 h-6 rounded-full shadow-md flex items-center justify-center transition-all duration-300
          ${isDark ? "translate-x-7 bg-slate-200" : "translate-x-0.5 bg-orange-500"}`}
      >
        {isDark
          ? <Moon size={12} className="text-slate-700" />
          : <Sun size={12} className="text-white" />}
      </span>
    </button>
  );
}