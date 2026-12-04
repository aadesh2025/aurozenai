"use client";
import { useSyncExternalStore } from "react";

// Light / dark switch. The initial theme is set before paint by a script in the document head.
const subscribe = (notify: () => void) => {
  window.addEventListener("aurozen:theme-change", notify);
  return () => window.removeEventListener("aurozen:theme-change", notify);
};
const getTheme = () => document.documentElement.dataset.theme === "dark" ? "dark" : "light";
const getServerTheme = () => "light";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme);
  const flip = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch { /* storage unavailable */ }
    window.dispatchEvent(new Event("aurozen:theme-change"));
  };
  return (
    <button onClick={flip} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} className={`grid h-10 w-10 place-items-center rounded-full border border-line text-ink/70 transition-colors hover:text-ink ${className}`}>
      {theme === "dark" ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" /></svg>
      )}
    </button>
  );
}
