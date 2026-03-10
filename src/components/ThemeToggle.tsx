"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <button
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "transparent",
          border: "1px solid var(--border-subtle)",
          cursor: "pointer",
        }}
        aria-label="Toggle Dark Mode"
      />
    );
  }

  const isDark = theme === "dark";

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      style={{
        width: 36,
        height: 36,
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "transparent",
        border: "1px solid var(--border-subtle)",
        cursor: "pointer",
        position: "relative",
        overflow: "hidden",
        color: "var(--text-main)",
        outline: "none",
        transition: "border-color 200ms var(--ease-out-expo)",
      }}
      className="theme-toggle-btn"
      aria-label="Toggle Dark Mode"
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.div
            key="moon"
            initial={{ y: -30, opacity: 0, scale: 0.5, rotate: -90 }}
            animate={{ y: 0, opacity: 1, scale: 1, rotate: 0 }}
            exit={{ y: 30, opacity: 0, scale: 0.5, rotate: 90 }}
            transition={{ duration: 0.4, type: "spring", stiffness: 300, damping: 20 }}
            style={{ position: "absolute", display: "flex" }}
          >
            <Moon size={18} strokeWidth={2.5} />
          </motion.div>
        ) : (
          <motion.div
            key="sun"
            initial={{ y: -30, opacity: 0, scale: 0.5, rotate: -90 }}
            animate={{ y: 0, opacity: 1, scale: 1, rotate: 0 }}
            exit={{ y: 30, opacity: 0, scale: 0.5, rotate: 90 }}
            transition={{ duration: 0.4, type: "spring", stiffness: 300, damping: 20 }}
            style={{ position: "absolute", display: "flex" }}
          >
            <Sun size={18} strokeWidth={2.5} />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );
}
