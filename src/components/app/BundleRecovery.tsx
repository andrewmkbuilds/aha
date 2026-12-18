import { useEffect } from "react";
import { isStaleBundleError, recoverStaleBundle } from "@/lib/bundleRecovery";

export default function BundleRecovery() {
  useEffect(() => {
    function onPreloadError(event: Event) {
      event.preventDefault();
      recoverStaleBundle();
    }

    function onError(event: ErrorEvent) {
      if (isStaleBundleError(event.message || event.error)) {
        recoverStaleBundle();
      }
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
