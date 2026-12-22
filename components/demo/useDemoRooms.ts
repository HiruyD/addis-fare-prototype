"use client";

import { useEffect, useState } from "react";
import type { RoomList } from "@/lib/demo-rooms";

const LIST_POLL_MS = 3000;

export interface DemoRoomsData {
  list: RoomList;
  /** Device clock when the list arrived (turns remainingMs into a deadline). */
  receivedAt: number;
}

/**
 * Live list of the two demo taxis while the picker is on screen. Polls every
 * 3 s while the tab is visible. `reload()` fetches again right away.
 */
export function useDemoRooms(active: boolean) {
  const [data, setData] = useState<DemoRoomsData | null>(null);
  const [error, setError] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    async function load() {
      if (document.visibilityState === "hidden") return;
      try {
        const res = await fetch("/api/demo-sessions", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const list = (await res.json()) as RoomList;
        if (stopped) return;
        setData({ list, receivedAt: Date.now() });
        setError(false);
      } catch {
        if (!stopped) setError(true);
      }
    }
    void load();
    const timer = setInterval(load, LIST_POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [active, nonce]);

  return { data, error, reload: () => setNonce((n) => n + 1) };
}
