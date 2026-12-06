"use client";
import { MotionConfig } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface Prefs { text: "md" | "lg" | "xl"; motion: "system" | "reduce" }
const PrefsCtx = createContext<{ prefs: Prefs; setPrefs: (p: Partial<Prefs>) => void }>({ prefs: { text: "md", motion: "system" }, setPrefs: () => {} });
export const usePrefs = () => useContext(PrefsCtx);

export function Providers({ children }: { children: React.ReactNode }) {
  const [prefs, set] = useState<Prefs>({ text: "md", motion: "system" });
  useEffect(() => {
    try { set((p) => ({ ...p, ...JSON.parse(localStorage.getItem("bs-prefs") || "{}") })); } catch {}
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  const setPrefs = useCallback((p: Partial<Prefs>) => {
    set((prev) => {
      const next = { ...prev, ...p };
      localStorage.setItem("bs-prefs", JSON.stringify(next));
      document.documentElement.dataset.text = next.text;
      document.documentElement.dataset.motion = next.motion;
      return next;
    });
  }, []);
  return (
    <PrefsCtx.Provider value={{ prefs, setPrefs }}>
      <MotionConfig reducedMotion={prefs.motion === "reduce" ? "always" : "user"} transition={{ type: "spring", stiffness: 260, damping: 30 }}>
        {children}
      </MotionConfig>
    </PrefsCtx.Provider>
  );
}
