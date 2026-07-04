"use client";

import React, { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export type AppMode = "green" | "red";

interface AppModeContextType {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  isRedZone: boolean;
}

const AppModeContext = createContext<AppModeContextType>({
  mode: "green",
  setMode: () => {},
  isRedZone: false,
});

export function AppModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<AppMode>("green");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("bhagi-app-mode") as AppMode | null;
      if (saved === "red" || saved === "green") {
        setModeState(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setMode = (newMode: AppMode) => {
    setModeState(newMode);
    try {
      localStorage.setItem("bhagi-app-mode", newMode);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <AppModeContext.Provider value={{ mode, setMode, isRedZone: mode === "red" }}>
      {children}
    </AppModeContext.Provider>
  );
}

export const useAppMode = () => useContext(AppModeContext);
