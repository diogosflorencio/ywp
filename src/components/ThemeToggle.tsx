"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    setTheme((document.documentElement.dataset.theme as "light" | "dark") || "light");
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("ywp-theme", next);
    setTheme(next);
    window.dispatchEvent(new Event("ywp-theme"));
  }

  return (
    <button className="theme-btn" onClick={toggle} aria-label="Alternar tema claro e escuro">
      {theme === "dark" ? "Tema claro" : "Tema escuro"}
    </button>
  );
}
