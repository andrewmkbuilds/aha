import { useEffect } from "react";

// A published app is redeployed with new hashed chunks. A tab that was open before a
// deploy can hold a route chunk that no longer matches the app running around it, and
// the first page opened after that fails to load its code (a chunk that is gone, or two
// builds of React in one page). Reloading once puts the visitor on the current build.
const KEY = "aha:bundle-recovery";
const WINDOW_MS = 30000;
const MAX_RELOADS = 2;

// Chunk failures and the React errors a mismatched build throws.
const SIGNATURE =
  /dynamically imported module|module script failed|reading 'useContext'|reading 'useState'|reading 'useEffect'|reading 'useRef'/;

export default function BundleRecovery() {
  useEffect(() => {
    function recover() {
      try {
        const now = Date.now();
        const recent = JSON.parse(window.sessionStorage.getItem(KEY) || "[]").filter(
          (at) => now - at < WINDOW_MS,
        );
        if (recent.length >= MAX_RELOADS) return;
        window.sessionStorage.setItem(KEY, JSON.stringify([...recent, now]));
      } catch {
        return;
      }
      window.location.reload();
    }

    function onPreloadError(event) {
      event.preventDefault();
      recover();
    }

    function onError(event) {
      const message = event?.message || event?.error?.message || "";
      if (SIGNATURE.test(message)) recover();
    }

    window.addEventListener("vite:preloadError", onPreloadError);
    window.addEventListener("error", onError);
    return () => {
      window.removeEventListener("vite:preloadError", onPreloadError);
      window.removeEventListener("error", onError);
    };
  }, []);

  return null;
}