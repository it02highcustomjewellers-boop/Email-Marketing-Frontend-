import { useEffect, useRef } from "react";

/** Refreshes visible data pages without changing filters, pagination, or UI state. */
export function useAutoRefresh(callback, intervalMs = 15_000) {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (!document.hidden) callbackRef.current?.();
    }, intervalMs);
    return () => window.clearInterval(interval);
  }, [intervalMs]);
}
