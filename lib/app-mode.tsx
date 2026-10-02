"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

export type AppMode = "green" | "red";

interface AppModeContextType {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  isRedZone: boolean;
}

const AppModeContext = createContext<AppModeContextType>({
  mode: "red",
  setMode: () => {},
  isRedZone: true,
});

const MODE_STORAGE_KEY = "bhagi-app-mode";
const SHELF_ROUTES = ["/products", "/cart", "/checkout", "/order-confirmation"];
const modeListeners = new Set<() => void>();
let memoryMode: AppMode = "red";

function matchesRoute(pathname: string, route: string) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

export function getRouteAppMode(pathname: string): AppMode | null {
  if (matchesRoute(pathname, "/food")) return "red";
  if (SHELF_ROUTES.some((route) => matchesRoute(pathname, route)))
    return "green";
  return null;
}

function getStoredMode(): AppMode {
  try {
    const saved = sessionStorage.getItem(MODE_STORAGE_KEY);
    if (saved === "red" || saved === "green") memoryMode = saved;
  } catch {
    // Fall back to the in-memory value when storage is unavailable.
  }
  return memoryMode;
}

function getServerMode(): AppMode {
  return "red";
}

function subscribeToMode(listener: () => void) {
  modeListeners.add(listener);
  return () => modeListeners.delete(listener);
}

function storeMode(newMode: AppMode) {
  memoryMode = newMode;
  try {
    sessionStorage.setItem(MODE_STORAGE_KEY, newMode);
  } catch {
    // The in-memory value still keeps the current page consistent.
  }
  modeListeners.forEach((listener) => listener());
}

export function AppModeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const routeMode = getRouteAppMode(pathname);
  const selectedMode = useSyncExternalStore(
    subscribeToMode,
    getStoredMode,
    getServerMode,
  );

  useEffect(() => {
    if (routeMode) storeMode(routeMode);
  }, [routeMode]);

  // Store-specific URLs are authoritative. This prevents a persisted toggle
  // value from pairing one store's page with the other store's cart and theme.
  const mode = routeMode ?? selectedMode;

  return (
    <AppModeContext.Provider
      value={{ mode, setMode: storeMode, isRedZone: mode === "red" }}
    >
      {children}
    </AppModeContext.Provider>
  );
}

export const useAppMode = () => useContext(AppModeContext);

export function AppModeScope({
  mode,
  children,
}: {
  mode: AppMode;
  children: ReactNode;
}) {
  const value = useMemo(
    () => ({ mode, isRedZone: mode === "red", setMode: () => {} }),
    [mode],
  );
  return (
    <AppModeContext.Provider value={value}>{children}</AppModeContext.Provider>
  );
}
