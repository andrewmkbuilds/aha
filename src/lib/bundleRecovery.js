// A published app is redeployed with new hashed chunks. A tab that was open before a
// deploy can hold a route chunk that no longer matches the app running around it, and
// the first page opened after that fails to load its code: a chunk that is gone, or two
// builds of React in one page. React reports that as a null context dispatcher, which
// reads as "Cannot read properties of null (reading 'useContext')".
const KEY = "aha:bundle-recovery";
const WINDOW_MS = 30000;
const MAX_RELOADS = 2;

// Chunk failures and the React errors a mismatched build throws.
const SIGNATURE =
  /dynamically imported module|module script failed|Invalid hook call|reading 'useContext'|reading 'useState'|reading 'useEffect'|reading 'useRef'|reading 'useMemo'|reading 'useCallback'/;

export function isStaleBundleError(error) {
  const message = typeof error === "string" ? error : error?.message || "";
  return SIGNATURE.test(message);
}

// Reloads onto the current build, at most MAX_RELOADS times in WINDOW_MS, so a page
// that genuinely fails on every load is not stuck reloading forever.
export function recoverStaleBundle() {
  try {
    const now = Date.now();
    const recent = JSON.parse(window.sessionStorage.getItem(KEY) || "[]").filter(
      (at) => now - at < WINDOW_MS,
    );
    if (recent.length >= MAX_RELOADS) return false;
    window.sessionStorage.setItem(KEY, JSON.stringify([...recent, now]));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}