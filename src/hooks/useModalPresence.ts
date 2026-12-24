import { useEffect, useRef, useState } from 'react';

/**
 * Keeps a modal mounted ONLY while open or playing its close transition,
 * with ZERO extra state update / re-render on the open click (`false -> true`).
 */
export function useModalPresence(open: boolean, exitMs = 200): boolean {
  const [exiting, setExiting] = useState(false);
  const prevOpenRef = useRef(open);

  if (prevOpenRef.current && !open && !exiting) {
    setExiting(true);
  } else if (open && exiting) {
    setExiting(false);
  }
  prevOpenRef.current = open;

  useEffect(() => {
    if (!exiting) return;
    const timer = setTimeout(() => setExiting(false), exitMs);
    return () => clearTimeout(timer);
  }, [exiting, exitMs]);

  return open || exiting;
}
