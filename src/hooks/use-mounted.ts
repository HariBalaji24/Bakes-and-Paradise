"use client";

import { useSyncExternalStore } from "react";

/** True after hydration. Avoids server/client mismatches for localStorage-backed state. */
export function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
